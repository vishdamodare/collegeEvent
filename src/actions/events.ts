"use server";

import { hasEnded, isEventExpired, isUnlimited, seatsHidden } from "@/lib/event-flags";
import { matchesExploreFilters, orderEventsForExplore, partitionExpiredLast } from "@/lib/event-order";
import { prisma } from "@/lib/prisma";
import { EventStatus, type Prisma } from "@prisma/client";
import { fuzzyRank } from "@/lib/fuzzy";
import { auth } from "@/lib/auth";
import { campusFor } from "@/lib/campuses";
import { allCampuses } from "@/lib/colleges";
import { generateQRCodeDataUrl } from "@/lib/ticket-generator";
import { format } from "date-fns";
import { headers } from "next/headers";

/**
 * Fetch published events for the homepage hero carousel.
 * Returns the 6 most upcoming published events with their images and categories.
 */
export async function getFeaturedEvents() {
  const events = await prisma.event.findMany({
    omit: { details: false },
    where: {
      status: EventStatus.PUBLISHED,
    },
    include: {
      category: true,
      images: true,
      organizer: {
        select: { id: true, name: true, image: true },
      },
      _count: { select: { registrations: { where: { status: { not: "CANCELLED" } } }, savedBy: true } },
    },
    orderBy: { date: "asc" },
  });

  return events
    .filter((e) => !e.isClosed && !hasEnded(e.date, e.details))
    .slice(0, 6)
    .map(({ details, ...e }) => {
      void details;
      return e;
    });
}

/**
 * Fetch all published events for the homepage grid sections.
 */
/** Adds hideSeats/isExpired and drops the (large) details JSON that was loaded only to read them. */
const flagSeats = <T extends { details?: unknown; status: string; isClosed: boolean; date: Date }>({ details, ...e }: T) => ({
  ...e,
  hideSeats: seatsHidden(details),
  isExpired: isEventExpired(e, details),
});

export async function getPublishedEvents(options?: {
  take?: number;
  skip?: number;
  categorySlug?: string;
  search?: string;
  sortBy?: "date" | "newest" | "oldest" | "alphabetical";
  statusFilter?: string;
  timeframe?: string;
}) {
  const { categorySlug, search, sortBy = "date", statusFilter, timeframe } = options ?? {};
  // Public action: never trust caller-supplied paging
  const take = Math.min(100, Math.max(1, Math.trunc(Number(options?.take ?? 12)) || 12));
  const skip = Math.max(0, Math.trunc(Number(options?.skip ?? 0)) || 0);
  const now = Date.now();

  const where: Record<string, unknown> = {
    status:
      statusFilter === "cancelled"
        ? EventStatus.CANCELLED
        : statusFilter === "completed"
          ? { in: [EventStatus.PUBLISHED, EventStatus.COMPLETED] }
          : EventStatus.PUBLISHED,
  };

  if (categorySlug) {
    where.category = { slug: categorySlug };
  }

  const orderBy = (() => {
    switch (sortBy) {
      case "newest": return { createdAt: "desc" as const };
      case "oldest": return { createdAt: "asc" as const };
      case "alphabetical": return { title: "asc" as const };
      case "date":
      default: return { date: "asc" as const };
    }
  })();

  const include = {
    category: true,
    images: { where: { isHero: true }, take: 1 },
    organizer: { select: { id: true, name: true, image: true, organizerProfile: { select: { college: true } } } },
    _count: { select: { registrations: { where: { status: { not: "CANCELLED" } } }, savedBy: true } },
  } satisfies Prisma.EventInclude;

  if (search?.trim()) {
    // Typo-tolerant search: rank the published events in memory (lower case, misspellings, partial words, "tech fest" = "techfest"),
    // keeping active/upcoming matches above expired ones, then page the result.
    const raw = await prisma.event.findMany({ where, include, orderBy, take: 1000, omit: { details: false } });
    const candidates = statusFilter || timeframe
      ? raw.filter((e) => matchesExploreFilters(e, { status: statusFilter, timeframe, now }))
      : raw;
    const preOrdered = orderEventsForExplore(candidates, sortBy, now);
    const ranked = partitionExpiredLast(
      fuzzyRank(preOrdered, search, (e) => [
        { text: e.title, weight: 2 },
        { text: e.category.name, weight: 1.2 },
        e.location,
        e.organizer.organizerProfile?.college,
        e.organizer.name,
        { text: e.description, weight: 0.5 },
      ]),
      now,
    );
    return { events: ranked.slice(skip, skip + take).map(flagSeats), total: ranked.length, hasMore: skip + take < ranked.length };
  }

  // Fetch only the lightweight fields needed to evaluate expiry (including details.schedule.end) and global sort order,
  // then hydrate full relations solely for the requested page.
  const allCandidates = await prisma.event.findMany({
    where,
    select: {
      id: true,
      status: true,
      isClosed: true,
      date: true,
      createdAt: true,
      title: true,
      details: true,
    },
    take: 1000,
  });

  const filtered = statusFilter || timeframe
    ? allCandidates.filter((e) => matchesExploreFilters(e, { status: statusFilter, timeframe, now }))
    : allCandidates;

  const ordered = orderEventsForExplore(filtered, sortBy, now);
  const total = ordered.length;
  const pageIds = ordered.slice(skip, skip + take).map((e) => e.id);

  if (pageIds.length === 0) {
    return { events: [], total, hasMore: false };
  }

  const pageRows = await prisma.event.findMany({
    where: { id: { in: pageIds } },
    include,
    omit: { details: false },
  });

  const byId = new Map(pageRows.map((row) => [row.id, row]));
  const events = pageIds
    .map((id) => byId.get(id))
    .filter((row): row is NonNullable<typeof row> => Boolean(row))
    .map(flagSeats);

  return { events, total, hasMore: skip + take < total };
}

/**
 * Fetch all active (non-archived) categories.
 */
export async function getCategories() {
  return prisma.category.findMany({
    where: { isArchived: false },
    include: {
      _count: { select: { events: { where: { status: EventStatus.PUBLISHED } } } },
    },
    orderBy: { name: "asc" },
  });
}

export async function getEventBySlug(slug: string) {
  const event = await prisma.event.findUnique({
    where: { slug },
    include: {
      category: true,
      images: { orderBy: { createdAt: "asc" } },
      organizer: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          organizerProfile: {
            select: {
              college: true,
              department: true,
              position: true,
              description: true,
              website: true,
              instagram: true,
              linkedin: true,
              address: true,
              verificationStatus: true,
            },
          },
          _count: { select: { events: { where: { status: EventStatus.PUBLISHED } } } },
        },
      },
      _count: { select: { registrations: { where: { status: { not: "CANCELLED" } } }, savedBy: true } },
    },
  });

  if (!event) return event;
  return { ...event, organizer: { ...event.organizer, totalEvents: event.organizer._count.events } };
}

/**
 * Fetch events by the same organizer (for "More by this organizer" section).
 */
export async function getEventsByOrganizer(organizerId: string, excludeEventId?: string) {
  const events = await prisma.event.findMany({
    omit: { details: false }, // only to read the hideSeats flag below; details itself is not passed on
    where: {
      organizerId,
      status: EventStatus.PUBLISHED,
      ...(excludeEventId ? { id: { not: excludeEventId } } : {}),
    },
    include: {
      category: true,
      images: { where: { isHero: true }, take: 1 },
      _count: { select: { registrations: { where: { status: { not: "CANCELLED" } } } } },
    },
    orderBy: { date: "asc" },
    take: 4,
  });
  return events
    .filter((e) => !e.isClosed && !hasEnded(e.date, e.details))
    .map(({ details, ...e }) => ({
      ...e,
      hideSeats: !!(details as { registration?: { hideSeats?: boolean } } | null)?.registration?.hideSeats,
    }));
}

/**
 * Fetch live upcoming events similar to a given category (falling back to any
 * upcoming published events) for expired / unavailable event pages.
 */
export async function getSimilarUpcomingEvents(categoryId?: string, excludeEventId?: string, limit = 3) {
  const candidates = await prisma.event.findMany({
    omit: { details: false },
    where: {
      status: EventStatus.PUBLISHED,
      isClosed: false,
      ...(excludeEventId ? { id: { not: excludeEventId } } : {}),
    },
    include: {
      category: true,
      images: { orderBy: { createdAt: "asc" }, take: 1 },
      organizer: { select: { id: true, name: true, image: true } },
      _count: { select: { registrations: { where: { status: { not: "CANCELLED" } } }, savedBy: true } },
    },
    orderBy: { date: "asc" },
    take: 24,
  });

  const live = candidates.filter((e) => !hasEnded(e.date, e.details));
  const sameCategory = categoryId ? live.filter((e) => e.categoryId === categoryId) : [];
  const others = categoryId ? live.filter((e) => e.categoryId !== categoryId) : live;

  return [...sameCategory, ...others].slice(0, limit).map(({ details, ...e }) => ({
    ...e,
    hideSeats: !!(details as { registration?: { hideSeats?: boolean } } | null)?.registration?.hideSeats,
  }));
}

/**
 * Fetch homepage stats (counts).
 */
export async function getHomepageStats() {
  const [totalEvents, totalCategories, totalOrganizers, totalStudents, colleges] = await Promise.all([
    prisma.event.count({ where: { status: EventStatus.PUBLISHED } }),
    prisma.category.count({ where: { isArchived: false } }),
    prisma.user.count({ where: { role: { in: ["ORGANIZER", "SUPER_ADMIN"] } } }),
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.organizerProfile.findMany({ select: { college: true } }),
  ]);

  // Distinct listed campuses, not raw college strings (typos / demo rows would inflate it)
  const totalColleges = new Set(colleges.map((c) => campusFor(c.college)?.slug).filter(Boolean)).size;
  return { totalEvents, totalCategories, totalOrganizers, totalStudents, totalColleges };
}

function getCityFromLocation(location: string): string {
  if (!location) return "Mumbai";
  const upper = location.toUpperCase();
  if (upper.includes("PUNE")) return "Pune";
  if (upper.includes("BENGALURU") || upper.includes("BANGALORE")) return "Bengaluru";
  if (upper.includes("DELHI")) return "Delhi";
  if (upper.includes("PILANI")) return "Pilani";
  if (upper.includes("BOMBAY") || upper.includes("MUMBAI")) return "Mumbai";
  return "Mumbai";
}

type PublicPricingDetails = {
  isFree?: boolean;
  fee?: number;
  tickets?: Array<{ price?: number }>;
};

function computeEventPriceLabel(details: unknown): { priceLabel: string; isFree: boolean } {
  const d = details as PublicPricingDetails | null | undefined;
  if (!d || d.isFree) return { priceLabel: "Free", isFree: true };
  const prices = [d.fee ?? 0, ...(d.tickets ?? []).map((t) => t.price ?? 0)].filter((p) => p > 0);
  if (prices.length === 0) return { priceLabel: "Free", isFree: true };
  return {
    priceLabel: `₹${Math.min(...prices).toLocaleString("en-IN")}${prices.length > 1 ? "+" : ""}`,
    isFree: false,
  };
}

async function fetchRankedUpcomingEvents(personal: boolean, limit: number) {
  const session = personal
    ? await auth.api.getSession({ headers: await headers() }).catch(() => null)
    : null;

  const user = session?.user;

  const allEvents = (
    await prisma.event.findMany({
      omit: { details: false },
      where: { status: EventStatus.PUBLISHED },
      include: {
        category: true,
        images: true,
        organizer: {
          select: {
            id: true,
            name: true,
            image: true,
            organizerProfile: {
              select: { college: true, verificationStatus: true },
            },
          },
        },
        _count: { select: { registrations: { where: { status: { not: "CANCELLED" } } }, savedBy: true } },
      },
      orderBy: { date: "asc" },
    })
  ).filter((e) => !e.isClosed && !hasEnded(e.date, e.details));

  if (!user || user.role !== "STUDENT") {
    return allEvents.slice(0, limit);
  }

  const studentProfile = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
  });

  if (!studentProfile) {
    return allEvents.slice(0, limit);
  }

  const collegeUpper = studentProfile.college.toUpperCase();
  let studentCity = "Mumbai";
  if (collegeUpper.includes("PUNE")) studentCity = "Pune";
  else if (collegeUpper.includes("BENGALURU") || collegeUpper.includes("BANGALORE")) studentCity = "Bengaluru";
  else if (collegeUpper.includes("DELHI") || collegeUpper.includes("BITS PILANI")) studentCity = "Delhi";
  else if (collegeUpper.includes("MUMBAI") || collegeUpper.includes("BOMBAY")) studentCity = "Mumbai";
  else if (collegeUpper.includes("PILANI")) studentCity = "Pilani";

  const scored = allEvents.map((evt) => {
    let score = 0;

    const eventCity = getCityFromLocation(evt.location);
    if (eventCity === studentCity) score += 20;
    if (evt.organizer.organizerProfile?.college === studentProfile.college) score += 35;

    const hasInterest = studentProfile.interests.some(
      (interest) =>
        evt.category.name.toLowerCase().includes(interest.toLowerCase()) ||
        evt.title.toLowerCase().includes(interest.toLowerCase())
    );
    if (hasInterest) score += 15;
    if (evt.organizer.organizerProfile?.verificationStatus === "APPROVED") score += 5;

    score += Math.min(10, evt._count.registrations * 0.5);
    return { evt, score };
  });

  scored.sort((a, b) => b.score - a.score);
  // The homepage schedule is "what's on in the next few days": the 3 soonest upcoming events always make the cut,
  // then personal score fills the rest (otherwise a student's own-college events push a sooner event off the list).
  const now = Date.now();
  const soonest = allEvents
    .filter((e) => e.date.getTime() >= now)
    .sort((x, y) => x.date.getTime() - y.date.getTime())
    .slice(0, 3);
  const pinned = new Set(soonest.map((e) => e.id));
  return [...soonest, ...scored.map((s) => s.evt).filter((e) => !pinned.has(e.id))].slice(0, limit);
}

// personal=false skips the session (and headers()), so the public homepage can be cached
export async function getRecommendedEvents(personal = true) {
  const ranked = await fetchRankedUpcomingEvents(personal, 8);
  return ranked.map(({ details, ...e }) => {
    void details;
    return e;
  });
}

/**
 * Enriched homepage events (up to `limit`, default 24) with safe public pricing and seat hints.
 */
export async function getHomeEvents(personal = true, limit = 24) {
  const safeLimit = Math.min(32, Math.max(1, Math.trunc(limit)));
  const ranked = await fetchRankedUpcomingEvents(personal, safeLimit);
  const weekCutoff = Date.now() + 7 * 86_400_000;
  return ranked.map(({ details, ...e }) => {
    const pricing = computeEventPriceLabel(details);
    const hideSeats = seatsHidden(details);
    const unlimited = isUnlimited(e.capacity);
    const seatsLeft = hideSeats || unlimited ? null : Math.max(0, e.capacity - e._count.registrations);
    return {
      ...e,
      priceLabel: pricing.priceLabel,
      isFree: pricing.isFree,
      isThisWeek: e.date.getTime() <= weekCutoff,
      hideSeats,
      seatsLeft,
    };
  });
}

/**
 * Per-student context for the live homepage (/home-live): saved event IDs, registered event IDs,
 * and the student's next upcoming QR pass. Never called on the cached public homepage.
 */
export async function getStudentHomeContext() {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  const user = session?.user;
  if (!user || user.role !== "STUDENT") return null;

  const studentProfile = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
    select: { id: true, college: true },
  });

  const [savedRows, regRows, ticketRows] = await Promise.all([
    prisma.savedEvent.findMany({ where: { userId: user.id }, select: { eventId: true } }),
    studentProfile
      ? prisma.registration.findMany({
          where: { studentId: studentProfile.id, status: { not: "CANCELLED" } },
          select: { eventId: true },
        })
      : Promise.resolve([]),
    studentProfile
      ? prisma.ticket.findMany({
          where: {
            studentId: studentProfile.id,
            status: { in: ["ACTIVE", "USED"] },
            event: { status: EventStatus.PUBLISHED, isClosed: false },
          },
          orderBy: { event: { date: "asc" } },
          take: 5,
          select: {
            id: true,
            ticketNumber: true,
            verificationToken: true,
            status: true,
            event: {
              select: {
                id: true,
                title: true,
                slug: true,
                date: true,
                location: true,
                details: true,
                images: { orderBy: { isHero: "desc" }, take: 1, select: { url: true } },
              },
            },
          },
        })
      : Promise.resolve([]),
  ]);

  const upcomingTicket = ticketRows.find((t) => !hasEnded(t.event.date, t.event.details)) ?? ticketRows[0] ?? null;
  let nextPass = null;
  if (upcomingTicket) {
    const qr = await generateQRCodeDataUrl(upcomingTicket.id, upcomingTicket.verificationToken);
    const parts = upcomingTicket.event.location.split(",");
    const venue = parts[0]?.trim() || upcomingTicket.event.location;
    const college = parts.length > 1 ? parts.slice(1).join(",").trim() : "Campus";
    nextPass = {
      ticketId: upcomingTicket.id,
      ticketNumber: upcomingTicket.ticketNumber,
      status: upcomingTicket.status,
      qr,
      eventTitle: upcomingTicket.event.title,
      eventSlug: upcomingTicket.event.slug,
      eventDate: format(new Date(upcomingTicket.event.date), "MMM d"),
      venue,
      college,
      img: upcomingTicket.event.images[0]?.url || "",
    };
  }

  return {
    firstName: user.name?.split(" ")[0] || "Student",
    college: studentProfile?.college ?? null,
    savedIds: savedRows.map((r) => r.eventId),
    registeredIds: regRows.map((r) => r.eventId),
    ticketCount: ticketRows.length,
    nextPass,
  };
}

export async function getCategoryRecommendations(personal = true) {
  const session = personal ? await auth.api.getSession({
    headers: await headers(),
  }).catch(() => null) : null;
  
  const user = session?.user;
  let studentCity = "Mumbai";

  if (user && user.role === "STUDENT") {
    const studentProfile = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
      select: { college: true }
    });
    if (studentProfile) {
      const collegeUpper = studentProfile.college.toUpperCase();
      if (collegeUpper.includes("PUNE")) studentCity = "Pune";
      else if (collegeUpper.includes("BENGALURU") || collegeUpper.includes("BANGALORE")) studentCity = "Bengaluru";
      else if (collegeUpper.includes("DELHI")) studentCity = "Delhi";
      else if (collegeUpper.includes("PILANI")) studentCity = "Pilani";
      else if (collegeUpper.includes("MUMBAI") || collegeUpper.includes("BOMBAY")) studentCity = "Mumbai";
    }
  }

  const categories = await prisma.category.findMany({
    where: { isArchived: false },
    include: {
      events: {
        where: { status: EventStatus.PUBLISHED },
        select: { location: true }
      }
    }
  });

  const list = categories.map(cat => {
    const liveEvents = cat.events.length;

    const cities: Record<string, number> = {};
    cat.events.forEach(e => {
      const city = getCityFromLocation(e.location);
      cities[city] = (cities[city] || 0) + 1;
    });

    let topCity = studentCity;
    let maxCount = 0;
    Object.entries(cities).forEach(([city, count]) => {
      if (count > maxCount) {
        maxCount = count;
        topCity = city;
      }
    });

    const isTrending = liveEvents > 2 || cat.slug === "hackathon" || cat.slug === "ai";

    return {
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      icon: cat.slug,
      liveEvents,
      nearestCity: `Mostly in ${topCity}`,
      trending: isTrending,
      color: cat.color || "var(--color-lime)"
    };
  });

  return list;
}

/**
 * Trending Campuses: the listed campuses (src/lib/campuses.ts) with real counts from published events and
 * non-cancelled registrations. Every listed campus always appears, even before its first event.
 */
const FEATURED_CAMPUSES = ["atharva-university", "atharva-college-of-engineering", "iit-bombay", "sibm-pune"];
const featuredRank = (slug: string) => { const i = FEATURED_CAMPUSES.indexOf(slug); return i < 0 ? FEATURED_CAMPUSES.length : i; };

export async function getDynamicColleges() {
  const organizers = await prisma.organizerProfile.findMany({
    select: {
      college: true,
      verificationStatus: true,
      pageHero: true,
      pageLogo: true,
      user: {
        select: {
          events: {
            where: { status: EventStatus.PUBLISHED },
            select: {
              date: true,
              isClosed: true,
              details: true,
              clickCount: true,
              category: { select: { name: true } },
              images: { orderBy: { createdAt: "asc" }, select: { url: true }, take: 1 },
              _count: { select: { registrations: { where: { status: { not: "CANCELLED" } } } } },
            },
          },
        },
      },
    },
  });

  const campuses = await allCampuses();
  const agg = new Map(
    campuses.map((c) => [
      c.slug,
      {
        activeEvents: 0,
        totalEvents: 0,
        clicks: 0,
        registrations: 0,
        verified: false,
        hero: "",
        logo: "",
        eventImg: "",
        categories: new Set<string>(),
      },
    ])
  );

  for (const org of organizers) {
    const campus = campusFor(org.college, campuses);
    if (!campus) continue; // test/demo organizers and unlisted colleges stay off the public site
    const a = agg.get(campus.slug)!;
    if (org.verificationStatus === "APPROVED") a.verified = true;
    a.hero ||= org.pageHero ?? ""; // the photo set in Admin > College Profile wins over the curated one
    a.logo ||= org.pageLogo ?? "";
    for (const ev of org.user.events) {
      const isActive = !ev.isClosed && !hasEnded(ev.date, ev.details);
      a.totalEvents += 1;
      if (isActive) a.activeEvents += 1;
      a.clicks += ev.clickCount ?? 0;
      a.registrations += ev._count.registrations;
      a.categories.add(ev.category.name);
      if (isActive && ev.images[0]?.url) a.eventImg ||= ev.images[0].url;
      else if (!a.eventImg && ev.images[0]?.url) a.eventImg = ev.images[0].url;
    }
  }

  return campuses
    .map((c) => {
      const a = agg.get(c.slug)!;
      return {
        name: c.name,
        short: c.short,
        loc: c.area,
        slug: c.slug,
        img: a.hero || c.img || a.eventImg || undefined,
        credit: a.hero ? undefined : c.credit,
        rating: c.rating?.toFixed(1),
        logo: a.logo || c.logo,
        accent: c.brand?.accent,
        tag: c.tag,
        events: String(a.activeEvents),
        registrations: String(a.registrations),
        clicks: a.clicks,
        totalEvents: a.totalEvents,
        verified: a.verified,
        categories: Array.from(a.categories).slice(0, 3).join(", ") || undefined,
      };
    })
    .sort(
      // Active events first, then higher clicks + registrations, then total events, then featured tie-breaker
      (x, y) =>
        Number(y.events) - Number(x.events) ||
        y.clicks + Number(y.registrations) - (x.clicks + Number(x.registrations)) ||
        y.totalEvents - x.totalEvents ||
        featuredRank(x.slug) - featuredRank(y.slug)
    );
}

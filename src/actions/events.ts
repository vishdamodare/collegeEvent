"use server";

import { hasEnded, isEventExpired, seatsHidden } from "@/lib/event-flags";
import { prisma } from "@/lib/prisma";
import { EventStatus, type Prisma } from "@prisma/client";
import { fuzzyRank } from "@/lib/fuzzy";
import { auth } from "@/lib/auth";
import { campusFor } from "@/lib/campuses";
import { allCampuses } from "@/lib/colleges";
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
}) {
  const { categorySlug, search, sortBy = "date" } = options ?? {};
  // Public action: never trust caller-supplied paging
  const take = Math.min(100, Math.max(1, Math.trunc(Number(options?.take ?? 12)) || 12));
  const skip = Math.max(0, Math.trunc(Number(options?.skip ?? 0)) || 0);

  const where: Record<string, unknown> = {
    status: EventStatus.PUBLISHED,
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
    // best match first, then page the result. The list is small (published events only), so this stays fast.
    const all = await prisma.event.findMany({ where, include, orderBy, take: 1000, omit: { details: false } });
    const ranked = fuzzyRank(all, search, (e) => [
      { text: e.title, weight: 2 },
      { text: e.category.name, weight: 1.2 },
      e.location,
      e.organizer.organizerProfile?.college,
      e.organizer.name,
      { text: e.description, weight: 0.5 },
    ]);
    return { events: ranked.slice(skip, skip + take).map(flagSeats), total: ranked.length, hasMore: skip + take < ranked.length };
  }

  const [events, total] = await Promise.all([
    prisma.event.findMany({ where, include, orderBy, take, skip, omit: { details: false } }),
    prisma.event.count({ where }),
  ]);

  return { events: events.map(flagSeats), total, hasMore: skip + take < total };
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

// personal=false skips the session (and headers()), so the public homepage can be cached
export async function getRecommendedEvents(personal = true) {
  const session = personal ? await auth.api.getSession({
    headers: await headers(),
  }).catch(() => null) : null;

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
  )
    .filter((e) => !e.isClosed && !hasEnded(e.date, e.details))
    .map(({ details, ...e }) => {
      void details;
      return e;
    });

  if (!user || user.role !== "STUDENT") {
    return allEvents.slice(0, 8);
  }

  const studentProfile = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
  });

  if (!studentProfile) {
    return allEvents.slice(0, 8);
  }

  const collegeUpper = studentProfile.college.toUpperCase();
  let studentCity = "Mumbai";
  if (collegeUpper.includes("PUNE")) studentCity = "Pune";
  else if (collegeUpper.includes("BENGALURU") || collegeUpper.includes("BANGALORE")) studentCity = "Bengaluru";
  else if (collegeUpper.includes("DELHI") || collegeUpper.includes("BITS PILANI")) studentCity = "Delhi";
  else if (collegeUpper.includes("MUMBAI") || collegeUpper.includes("BOMBAY")) studentCity = "Mumbai";
  else if (collegeUpper.includes("PILANI")) studentCity = "Pilani";

  const scored = allEvents.map(evt => {
    let score = 0;

    const eventCity = getCityFromLocation(evt.location);
    if (eventCity === studentCity) {
      score += 20;
    }

    if (evt.organizer.organizerProfile?.college === studentProfile.college) {
      score += 35;
    }

    const hasInterest = studentProfile.interests.some(interest => 
      evt.category.name.toLowerCase().includes(interest.toLowerCase()) ||
      evt.title.toLowerCase().includes(interest.toLowerCase())
    );
    if (hasInterest) {
      score += 15;
    }

    if (evt.organizer.organizerProfile?.verificationStatus === "APPROVED") {
      score += 5;
    }

    score += Math.min(10, evt._count.registrations * 0.5);

    return { evt, score };
  });

  scored.sort((a, b) => b.score - a.score);
  // The homepage schedule is "what's on in the next few days": the 3 soonest upcoming events always make the cut,
  // then personal score fills the rest (otherwise a student's own-college events push a sooner event off the list).
  const now = Date.now();
  const soonest = allEvents.filter((e) => e.date.getTime() >= now).sort((x, y) => x.date.getTime() - y.date.getTime()).slice(0, 3);
  const pinned = new Set(soonest.map((e) => e.id));
  return [...soonest, ...scored.map((s) => s.evt).filter((e) => !pinned.has(e.id))].slice(0, 8);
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

  const icons: Record<string, string> = {
    ai: "🤖",
    technical: "💻",
    hackathon: "🏆",
    sports: "⚽",
    dance: "💃",
    music: "🎵",
    robotics: "⚙️",
    gaming: "🎮",
    startup: "🚀",
    cultural: "🎭",
  };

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
      icon: icons[cat.slug] || cat.icon || "🏷️",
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
const FEATURED_CAMPUSES = ["atharva-university", "atharva-college-of-engineering", "iit-bombay"];
const featuredRank = (slug: string) => { const i = FEATURED_CAMPUSES.indexOf(slug); return i < 0 ? FEATURED_CAMPUSES.length : i; };

export async function getDynamicColleges() {
  const organizers = await prisma.organizerProfile.findMany({
    select: {
      college: true,
      verificationStatus: true,
      pageHero: true,
      user: {
        select: {
          events: {
            where: { status: EventStatus.PUBLISHED },
            select: {
              category: { select: { name: true } },
              _count: { select: { registrations: { where: { status: { not: "CANCELLED" } } } } },
            },
          },
        },
      },
    },
  });

  const campuses = await allCampuses();
  const agg = new Map(campuses.map((c) => [c.slug, { events: 0, registrations: 0, verified: false, hero: "", categories: new Set<string>() }]));
  for (const org of organizers) {
    const campus = campusFor(org.college, campuses);
    if (!campus) continue; // test/demo organizers and unlisted colleges stay off the public site
    const a = agg.get(campus.slug)!;
    if (org.verificationStatus === "APPROVED") a.verified = true;
    a.hero ||= org.pageHero ?? ""; // the photo set in Admin > College Profile wins over the curated one
    for (const ev of org.user.events) {
      a.events += 1;
      a.registrations += ev._count.registrations;
      a.categories.add(ev.category.name);
    }
  }

  return campuses.map((c) => {
    const a = agg.get(c.slug)!;
    return {
      name: c.name,
      short: c.short,
      loc: c.area,
      slug: c.slug,
      img: a.hero || c.img,
      credit: a.hero ? undefined : c.credit,
      rating: c.rating?.toFixed(1),
      logo: c.logo,
      accent: c.brand?.accent,
      tag: c.tag,
      events: String(a.events),
      registrations: String(a.registrations),
      verified: a.verified,
      categories: Array.from(a.categories).slice(0, 3).join(", ") || undefined,
    };
  }).sort(
    // Featured order first (Atharva University, Atharva College, IIT Bombay), then rated campuses, then by activity
    (x, y) => featuredRank(x.slug) - featuredRank(y.slug) || Number(y.rating ?? 0) - Number(x.rating ?? 0) || Number(y.events) - Number(x.events) || Number(y.registrations) - Number(x.registrations)
  );
}

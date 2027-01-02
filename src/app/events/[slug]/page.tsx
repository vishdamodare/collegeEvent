import { getAdminUser } from "@/lib/admin-auth";
import type { ComponentProps } from "react";
import type { AdminEvent } from "@/types/admin";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEventBySlug, getEventsByOrganizer, getSimilarUpcomingEvents } from "@/actions/events";
import { EventDetailClient } from "./EventDetailClient";
import { ExpiredEventView } from "@/components/events/ExpiredEventView";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import type { PublicEventDetails } from "@/components/events/EventExtraDetails";
import { eventEndsAt, getEventLifecycleStatus, isEventExpired } from "@/lib/event-flags";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { getSessionCookie } from "better-auth/cookies";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_NAME, absoluteUrl, breadcrumbLd, clip, istDate } from "@/lib/seo";
import { campusFor } from "@/lib/campuses";

const cacheKey = process.env.VERCEL_GIT_COMMIT_SHA ?? "dev";

async function fetchPublicEventBundle(slug: string) {
  const raw = await prisma.event.findUnique({
    where: { slug },
    omit: { details: false },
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
          _count: { select: { events: { where: { status: "PUBLISHED" } } } },
        },
      },
      _count: { select: { registrations: { where: { status: { not: "CANCELLED" } } }, savedBy: true } },
    },
  });

  if (!raw || raw.status === "DRAFT") return null;

  const { details, ...eventRest } = raw;
  const event = {
    ...eventRest,
    organizer: { ...eventRest.organizer, totalEvents: eventRest.organizer._count.events },
  };
  const relatedEvents = await getEventsByOrganizer(event.organizerId, event.id);
  return { event, details: details ?? null, relatedEvents };
}

function hydrateDates<T extends { date: Date | string; createdAt?: Date | string; updatedAt?: Date | string }>(row: T): T {
  return {
    ...row,
    date: new Date(row.date),
    ...(row.createdAt ? { createdAt: new Date(row.createdAt) } : {}),
    ...(row.updatedAt ? { updatedAt: new Date(row.updatedAt) } : {}),
  };
}

// Cache public event + details + related events across requests (60s TTL, invalidated on event edits).
// Never caches DRAFTs or user-specific registration/ticket state.
const getCachedPublicEventBundle = cache(async (slug: string) => {
  const cached = await unstable_cache(
    () => fetchPublicEventBundle(slug),
    ["public-event-page", cacheKey, slug],
    { revalidate: 60, tags: ["events", `event-${slug}`] },
  )();
  if (!cached) return null;
  return {
    event: hydrateDates(cached.event),
    details: cached.details,
    relatedEvents: cached.relatedEvents.map(hydrateDates),
  };
});

// Fallback for DRAFT events or cache misses: single request-memoized lookup
const getDraftEventFallback = cache(async (slug: string) => {
  const event = await getEventBySlug(slug);
  if (!event) return null;
  const [row, relatedEvents] = await Promise.all([
    prisma.event.findUnique({ where: { id: event.id }, select: { details: true } }),
    getEventsByOrganizer(event.organizerId, event.id),
  ]);
  return { event, details: row?.details ?? null, relatedEvents };
});

const getEventPageData = cache(async (slug: string) => {
  return (await getCachedPublicEventBundle(slug)) ?? (await getDraftEventFallback(slug));
});

interface EventDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: EventDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const bundle = await getEventPageData(slug);

  if (!bundle) {
    return { title: "Event not found — CollegeEvent", robots: { index: false, follow: true } };
  }

  const { event, details } = bundle;
  const rawDetails = details as { seo?: { title?: string; description?: string; keywords?: string[] } } | null;
  const seo = rawDetails?.seo;

  const rawHero = event.images.find((i) => i.isHero)?.url || event.images[0]?.url;
  const heroImage = rawHero ? (rawHero.startsWith("http") ? rawHero : absoluteUrl(rawHero)) : undefined;
  const college = campusFor(event.organizer.organizerProfile?.college)?.name ?? event.organizer.organizerProfile?.college;
  const isPublic = event.status === "PUBLISHED" || event.status === "COMPLETED";
  const lifecycle = getEventLifecycleStatus(event, details);
  const statusPrefix = lifecycle === "EXPIRED" ? "Event Ended — " : lifecycle === "CANCELLED" ? "Event Cancelled — " : "";
  // e.g. "Tue, 15 Dec 2026 at IIT Bombay. Perceptron is Techfest's flagship AI hackathon…"
  const fallbackDescription = clip(`${statusPrefix}${istDate(event.date)}${college ? ` at ${college}` : ""}. ${event.description}`);
  const description = seo?.description?.trim() || fallbackDescription;
  const fallbackTitle = `${event.title}${college && !event.title.toLowerCase().includes(college.toLowerCase().split(" ")[0]) ? ` — ${college}` : ""} | CollegeEvent`;
  const title = seo?.title?.trim() || fallbackTitle;
  const socialTitle = seo?.title?.trim() || event.title;
  const keywords = seo?.keywords?.length
    ? seo.keywords
    : [
        event.title,
        event.category.name,
        ...(college ? [college] : []),
        event.location,
        `${event.category.name} ${new Date(event.date).getFullYear()}`,
        SITE_NAME,
      ].filter(Boolean);
  const path = `/events/${event.slug}`;
  const canonicalUrl = absoluteUrl(path);

  return {
    title,
    description,
    keywords,
    alternates: { canonical: canonicalUrl },
    // Drafts / cancelled / archived are organizer-only previews: never index them
    robots: isPublic ? undefined : { index: false, follow: false },
    openGraph: {
      title: socialTitle,
      description,
      url: canonicalUrl,
      siteName: SITE_NAME,
      locale: "en_IN",
      type: "website",
      images: heroImage ? [{ url: heroImage, alt: `${event.title} banner` }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: heroImage ? [heroImage] : undefined,
    },
  };
}

export default async function EventDetailPage({ params }: EventDetailPageProps) {
  const { slug } = await params;
  const reqHeaders = await headers();
  const hasSessionCookie = !!getSessionCookie(reqHeaders);

  const [bundle, session] = await Promise.all([
    getEventPageData(slug),
    hasSessionCookie ? auth.api.getSession({ headers: reqHeaders }) : Promise.resolve(null),
  ]);

  if (!bundle) {
    notFound();
  }

  const { event, details: rawDetails, relatedEvents } = bundle;
  const user = session?.user;

  // Drafts are organizer-only previews; published/completed/archived/cancelled show publicly (expired UI when ended/archived/cancelled)
  const isPublic = event.status !== "DRAFT";
  let teamPreview = false;
  if (event.status === "DRAFT" && user && user.id !== event.organizerId && user.role !== "SUPER_ADMIN") {
    // Only now (rare) look up team membership: public views stay as cheap as before
    teamPreview = (await getAdminUser()).access?.ownerId === event.organizerId;
  }
  if (!isPublic && user?.id !== event.organizerId && user?.role !== "SUPER_ADMIN" && !teamPreview) {
    notFound();
  }

  let isRegistered = false;
  let registrationDetails: ComponentProps<typeof EventDetailClient>["registrationDetails"] = null;

  let profile = null;
  if (user && user.role === "STUDENT") {
    profile = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
      include: {
        user: {
          select: { name: true, email: true },
        },
        // Same round trip: this student's registration for this event, if any
        registrations: { where: { eventId: event.id }, include: { ticket: true }, take: 1 },
      },
    });
    if (profile) {
      const registration = profile.registrations[0];
      if (registration) {
        isRegistered = registration.status === "CONFIRMED" || registration.status === "CHECKED_IN";
        registrationDetails = {
          id: registration.id,
          status: registration.status,
          checkedIn: registration.checkedIn,
          registeredAt: registration.registeredAt.toISOString(),
          ticket: registration.ticket
            ? {
                id: registration.ticket.id,
                ticketNumber: registration.ticket.ticketNumber,
                qrCode: registration.ticket.qrCode,
                status: registration.ticket.status,
              }
            : null,
        };
      }
    }
  }

  const details = toPublicDetails(rawDetails, isRegistered);

  const isStaffOwner = user?.id === event.organizerId || user?.role === "SUPER_ADMIN" || teamPreview;
  const expired =
    event.status === "ARCHIVED" ||
    isEventExpired(event, { schedule: { end: details?.endsAt || undefined } });

  const jsonLd = eventJsonLd(event, rawDetails);

  if (expired && !isStaffOwner) {
    const similarEvents = await getSimilarUpcomingEvents(event.categoryId, event.id, 6);
    const college = campusFor(event.organizer.organizerProfile?.college)?.name ?? event.organizer.organizerProfile?.college;
    return (
      <>
        {isPublic && <JsonLd data={jsonLd} />}
        <ExpiredEventView
          event={{
            title: event.title,
            date: event.date,
            location: event.location,
            college,
            categoryName: event.category.name,
            categorySlug: event.category.slug,
            status: event.status,
          }}
          isRegistered={isRegistered}
          similarEvents={similarEvents}
        />
      </>
    );
  }

  return (
    <>
    {isPublic && <JsonLd data={jsonLd} />}
    <EventDetailClient
      event={event}
      details={details}
      relatedEvents={relatedEvents}
      isRegistered={isRegistered}
      registrationDetails={registrationDetails}
      initialProfile={profile}
    />
    </>
  );
}

// Only what students may see: coupon codes and admin settings never leave the server,
// online meeting link/password only for registered students.
function toPublicDetails(raw: unknown, isRegistered: boolean): PublicEventDetails | null {
  if (!raw || typeof raw !== "object") return null;
  // Stored by the admin EventWizard in AdminEvent shape; any field may be missing on older events
  const d = raw as Partial<AdminEvent>;
  return {
    externalRegistrationUrl: /^https:\/\//.test((d.registration as { externalUrl?: string } | undefined)?.externalUrl ?? "") ? (d.registration as { externalUrl?: string }).externalUrl : "",
    quickRegister: !!(d.registration as { quickRegister?: boolean } | undefined)?.quickRegister,
    hideSeats: !!(d.registration as { hideSeats?: boolean } | undefined)?.hideSeats,
    end: d.schedule?.end || null,
    registrationCloses: d.schedule?.registrationCloses || null,
    venueType: d.venue?.venueType || "OFFLINE",
    address: d.venue?.address || "",
    googleMapsLink: d.venue?.googleMapsLink || "",
    platform: d.venue?.venueType !== "OFFLINE" ? d.venue?.platform || "" : "",
    meetingLink: isRegistered ? d.venue?.meetingLink || "" : "",
    meetingPassword: isRegistered ? d.venue?.password || "" : "",
    payAtVenue: !!(d.pricing as { payAtVenue?: boolean } | undefined)?.payAtVenue,
    endsAt: (d.schedule as { end?: string } | undefined)?.end,
    isFree: d.pricing?.isFree ?? true,
    fee: Number(d.pricing?.fee) || 0,
    tickets: d.pricing?.ticketingEnabled
      ? (d.pricing?.tickets || []).map((t) => ({ name: t.name, price: Number(t.price) || 0, description: t.description || "" }))
      : [],
    refundPolicy: d.pricing?.refundPolicy || "",
    rules: {
      eligibility: d.rules?.eligibility || "",
      requirements: d.rules?.requirements || "",
      instructions: d.rules?.instructions || "",
      dressCode: d.rules?.dressCode || "",
      codeOfConduct: d.rules?.codeOfConduct || "",
      judgingCriteria: d.rules?.judgingCriteria || "",
    },
    // Skip empty placeholder rows ("1st Prize" with no amount or goodies) that older saves kept
    prizes: (d.rules?.prizes || []).filter((p) => p?.title && (Number(p.cashPrize) > 0 || p.goodies || p.description || !/^\d(st|nd|rd|th) prize$/i.test(p.title.trim()))),
    faqs: (d.rules?.faqs || []).filter((f) => f?.question),
    contact: {
      name: d.contact?.coordinatorName || "",
      email: d.contact?.coordinatorEmail || "",
      phone: d.contact?.coordinatorPhone || "",
    },
    contacts: Array.isArray((d.contact as unknown as { contacts?: { name?: string; email?: string; phone?: string }[] } | undefined)?.contacts)
      ? ((d.contact as unknown as { contacts: { name?: string; email?: string; phone?: string }[] }).contacts)
          .map((c) => ({ name: c?.name || "", email: c?.email || "", phone: c?.phone || "" }))
          .filter((c) => c.name || c.email || c.phone)
      : undefined,
    sponsors: (d.sponsors || [])
      .filter((s) => s?.name && s.visibility !== false)
      .map((s) => ({ name: s.name, category: s.category, logoUrl: s.logoUrl || "", websiteUrl: s.websiteUrl || "" })),
    links: {
      promoVideo: d.media?.promoVideoUrl || "",
      brochure: d.media?.brochurePdfUrl || "",
      rulebook: d.media?.rulebookPdfUrl || "",
    },
  };
}

type EventForLd = NonNullable<Awaited<ReturnType<typeof getEventBySlug>>>;

/** schema.org Event + breadcrumbs, built only from real data the page also shows. */
function eventJsonLd(event: EventForLd, details: unknown) {
  // schema.org Event, built only from real data the page also shows (Google event results: date, venue, image)
  const rawHero = event.images.find((i) => i.isHero)?.url || event.images[0]?.url;
  const heroImage = rawHero ? (rawHero.startsWith("http") ? rawHero : absoluteUrl(rawHero)) : undefined;
  const raw = details as {
    schedule?: { end?: string; registrationOpens?: string; registrationCloses?: string };
    venue?: { address?: string; venueType?: string };
    pricing?: { isFree?: boolean; fee?: number };
    registration?: { externalUrl?: string };
    rules?: { prizes?: unknown[] };
  } | null;
  const campus = campusFor(event.organizer.organizerProfile?.college);
  const url = absoluteUrl(`/events/${event.slug}`);
  const lifecycle = getEventLifecycleStatus(event, details);
  const upcoming = event.status === "PUBLISHED" && (lifecycle === "UPCOMING" || lifecycle === "ONGOING");
  const closes = raw?.schedule?.registrationCloses;
  const regOpen = upcoming && !event.isClosed && (!closes || new Date(closes).getTime() > Date.now());
  const computedEndDate = eventEndsAt(event.date, details);
  const venueType = raw?.venue?.venueType;
  const eventAttendanceMode =
    venueType === "ONLINE"
      ? "https://schema.org/OnlineEventAttendanceMode"
      : venueType === "HYBRID"
        ? "https://schema.org/MixedEventAttendanceMode"
        : "https://schema.org/OfflineEventAttendanceMode";
  const schemaEventStatus =
    lifecycle === "CANCELLED"
      ? "https://schema.org/EventCancelled"
      : "https://schema.org/EventScheduled";
  const isFree = raw?.pricing?.isFree ?? true;
  const fee = isFree ? 0 : Number(raw?.pricing?.fee) || 0;
  const offerUrl = raw?.registration?.externalUrl && /^https:\/\//.test(raw.registration.externalUrl)
    ? raw.registration.externalUrl
    : url;

  return [
    {
      "@context": "https://schema.org",
      "@type": "Event",
      name: event.title,
      description: event.description.slice(0, 500),
      url,
      startDate: event.date.toISOString(),
      endDate: computedEndDate.toISOString(),
      eventStatus: schemaEventStatus,
      eventAttendanceMode,
      location: {
        "@type": "Place",
        name: event.location,
        address: {
          "@type": "PostalAddress",
          streetAddress: raw?.venue?.address || event.location,
          ...(campus ? { addressLocality: campus.city, addressRegion: campus.state } : {}),
          addressCountry: "IN",
        },
      },
      ...(heroImage ? { image: [heroImage] } : {}),
      organizer: {
        "@type": "Organization",
        name: campus?.name ?? event.organizer.organizerProfile?.college ?? event.organizer.name,
        ...(campus ? { url: absoluteUrl(`/colleges/${campus.slug}`) } : {}),
      },
      isAccessibleForFree: isFree,
      ...(upcoming
        ? {
            offers: {
              "@type": "Offer",
              url: offerUrl,
              price: fee,
              priceCurrency: "INR",
              availability: regOpen && event._count.registrations < event.capacity ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
              ...(raw?.schedule?.registrationOpens ? { validFrom: new Date(raw.schedule.registrationOpens).toISOString() } : {}),
            },
          }
        : {}),
    },
    breadcrumbLd([["Home", "/"], ["Events", "/events"], [event.title, `/events/${event.slug}`]]),
  ];
}

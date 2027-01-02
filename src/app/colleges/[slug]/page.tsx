import { notFound } from "next/navigation";
import { isEventExpired } from "@/lib/event-flags";
import { orderEventsForExplore } from "@/lib/event-order";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { EventTimeline } from "@/components/colleges/EventTimeline";
import { ShowcaseEventGrid } from "@/components/colleges/ShowcaseEventGrid";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { MapPin, Globe, Mail, BookOpen, ArrowLeft, ArrowUpRight, BadgeCheck } from "lucide-react";
import Image from "next/image";
import { brandFromAccent, campusBySlug, campusFor, normalizeWebsite } from "@/lib/campuses";
import { allCampuses } from "@/lib/colleges";
import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { Project50Celebration } from "@/components/colleges/Project50Celebration";
import { absoluteUrl, breadcrumbLd } from "@/lib/seo";

const Instagram = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const Linkedin = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

interface CollegePageProps {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: CollegePageProps): Promise<Metadata> {
  const campus = campusBySlug((await params).slug, await allCampuses());
  if (!campus) return { title: "College not found — CollegeEvent", robots: { index: false, follow: true } };
  const title = `${campus.name} Events, Fests & Competitions | CollegeEvent`;
  const description = `Upcoming fests, hackathons and competitions at ${campus.name}${campus.area ? `, ${campus.area}` : ""}. See event dates and venues, and register free on CollegeEvent.`;
  const path = `/colleges/${campus.slug}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, type: "website", ...(campus.img ? { images: [{ url: campus.img, alt: campus.name }] } : {}) },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** The https link an event's registration happens on (Google Form, fest portal), if it isn't registered on CollegeEvent itself. */
function externalRegistrationUrl(details: unknown) {
  const u = (details as { registration?: { externalUrl?: string } } | null)?.registration?.externalUrl;
  return u && /^https:\/\//.test(u) ? u : undefined;
}

export default async function CollegeDetailPage({ params }: CollegePageProps) {
  const { slug } = await params;

  const campuses = await allCampuses();
  const campus = campusBySlug(slug, campuses);
  if (!campus) notFound();

  // Fetch organizers and match by slug
  const organizers = await prisma.organizerProfile.findMany({
    include: {
      user: {
        include: {
          events: {
            where: { status: { in: ["PUBLISHED", "COMPLETED", "ARCHIVED"] } },
            omit: { details: false }, // needed for each event's outside-registration link and shortDescription (details is omitted by default)
            include: { category: true, images: true, registrations: { where: { status: { not: "CANCELLED" } }, select: { id: true } } }
          }
        }
      }
    }
  });

  // All organizer accounts of this campus; the one with the most events supplies the contact/social details
  const campusOrgs = organizers.filter((org) => campusFor(org.college, campuses)?.slug === slug);
  const organizer = [...campusOrgs].sort((x, y) => y.user.events.length - x.user.events.length)[0];
  if (!organizer) notFound();

  const collegeName = campus.name;
  // Every event an organizer of this college publishes is listed here, wherever its venue is; archived ones with posters stay as a "what they host" showcase
  const allCollegeEvents = campusOrgs.flatMap((org) => org.user.events);
  const events = allCollegeEvents.filter((e) => e.status === "PUBLISHED" || e.status === "COMPLETED");
  const showcaseEvents = allCollegeEvents.filter((e) => e.status === "ARCHIVED" && e.images.length > 0);
  const orderedEvents = orderEventsForExplore(events, "date");
  const upcomingEvents = orderedEvents.filter((e) => !isEventExpired(e, e.details));
  const pastEvents = orderedEvents.filter((e) => isEventExpired(e, e.details));
  const totalRegistrations = events.reduce((sum, e) => sum + e.registrations.length, 0);

  // Only organizers who actually run events are listed as the team (no demo/placeholder accounts)
  const team = campusOrgs
    .filter((org) => org.user.events.some((e) => e.status === "PUBLISHED" || e.status === "COMPLETED" || (e.status === "ARCHIVED" && e.images.length > 0)))
    .map((org) => ({
      name: org.user.name,
      role: org.position,
      department: org.department,
      verified: org.verificationStatus === "APPROVED",
      img: org.user.image,
    }));

  // Gallery images from events
  const seen = new Set<string>();
  const gallery = events
    .flatMap((e) => e.images.map((img) => ({ url: img.url, title: e.title, slug: e.slug, category: e.category.name })))
    .filter((g) => g.url && !seen.has(g.url) && seen.add(g.url))
    .slice(0, 7);

  const { state } = campus;

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "CollegeOrUniversity",
      name: campus.name,
      url: absoluteUrl(`/colleges/${campus.slug}`),
      address: { "@type": "PostalAddress", ...(campus.area && !campus.city ? { streetAddress: campus.area } : {}), ...(campus.city ? { addressLocality: campus.city, addressRegion: campus.state } : {}), addressCountry: "IN" },
      ...(campus.img ? { image: absoluteUrl(campus.img) } : {}),
      // Only the events actually listed on this page
      event: upcomingEvents.slice(0, 20).map((e) => ({
        "@type": "Event",
        name: e.title,
        startDate: e.date.toISOString(),
        url: absoluteUrl(`/events/${e.slug}`),
        location: { "@type": "Place", name: e.location, address: { "@type": "PostalAddress", streetAddress: e.location, addressLocality: campus.city, addressRegion: campus.state, addressCountry: "IN" } },
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        eventStatus: "https://schema.org/EventScheduled",
      })),
    },
    breadcrumbLd([["Home", "/"], ["Colleges", "/colleges"], [campus.name, `/colleges/${campus.slug}`]]),
  ];

  // Brand: the page wears the college's own colours, in light mode regardless of the site theme
  // Content edited in Admin > College Profile wins over the built-in defaults
  const cms = campusOrgs.find((o) => o.pageTagline || o.pageCredentials || o.pageLogo || o.pageHero || o.pageAccent || o.description || o.website) ?? organizer;
  const custom = brandFromAccent(cms.pageAccent);
  const accent = custom?.accent ?? campus.brand?.accent ?? "#2451FF";
  const deep = custom?.deep ?? campus.brand?.deep ?? "#1D3FCC";
  const light = custom?.light ?? campus.brand?.light ?? "#7C9BFF";
  const credentials: [string, string][] = Array.isArray(cms.pageCredentials)
    ? (cms.pageCredentials as { label: string; detail: string }[]).map((c) => [c.label, c.detail])
    : (campus.brand?.credentials ?? []);
  const logo = cms.pageLogo || campus.logo;
  const heroImg = cms.pageHero || campus.img;
  const rawCmsSite = normalizeWebsite(cms.website);
  const isThirdPartyPlatform = rawCmsSite && /\b(unstop\.com|devfolio\.co|lu\.ma|eventbrite\.|konfhub\.com|townscript\.com)\b/i.test(rawCmsSite);
  const site = (isThirdPartyPlatform ? undefined : rawCmsSite) ?? campus.site;
  const tagline = cms.pageTagline || `Fests, hackathons and competitions${campus.area ? ` from ${campus.area}` : ""}. Find what is on, then register free.`;
  const about = cms.description || `${collegeName} hosts its fests, technical events and competitions on CollegeEvent. Browse the schedule, pick an event and register in a minute.`;
  const upcoming = [...upcomingEvents].sort((a, b) => +new Date(a.date) - +new Date(b.date));
  const next = upcoming[0];
  const categoryCount = new Set([...events, ...showcaseEvents].map((e) => e.category.name)).size;
  const fmt = (d: Date | string, o: Intl.DateTimeFormatOptions) =>
    new Date(d).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", ...o });
  const siteHost = site?.replace(/^https?:\/\//i, "").replace(/\/$/, "");
  const mapQuery = encodeURIComponent([campus.name, campus.area].filter(Boolean).join(", "));

  const nav: [string, string][] = [
    ["Events", "#events"],
    ["About", "#about"],
    ...(gallery.length ? ([["Gallery", "#gallery"]] as [string, string][]) : []),
    ...(team.length ? ([["Team", "#team"]] as [string, string][]) : []),
    ["Contact", "#contact"],
  ];
  const btn = "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2";

  return (
    <div
      style={{ "--a": accent, "--d": deep, "--dl": light } as React.CSSProperties}
      className="college-theme min-h-screen bg-[color:var(--c-bg)] text-[color:var(--c-fg)] font-archivo [&_a:focus-visible]:outline-[var(--dt)]"
    >
      <JsonLd data={ld} />
      {campus.slug === "atharva-university" && <Project50Celebration />}

      {/* Clean Single-Row Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[color:var(--c-line)] bg-[color-mix(in_srgb,var(--c-bg)_92%,transparent)] backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <Link
              href="/colleges"
              aria-label="Back to all colleges"
              className="w-9 h-9 shrink-0 rounded-full border border-[color:var(--c-line)] bg-[color:var(--c-card)] flex items-center justify-center text-[color:var(--c-muted)] hover:text-[var(--dt)] hover:border-[var(--d)] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <a href="#top" className="flex items-center gap-2.5 min-w-0">
              <span className="relative w-9 h-9 shrink-0 rounded-xl bg-white border border-[color:var(--c-line)] overflow-hidden">
                {logo ? (
                  <Image src={logo} alt={`${collegeName} logo`} fill className="object-contain p-1" sizes="36px" priority />
                ) : (
                  <span className="w-9 h-9 bg-[var(--a)] text-white flex items-center justify-center text-sm font-anton">{campus.short.charAt(0)}</span>
                )}
              </span>
              <span className="min-w-0">
                <span className="block font-bold text-sm sm:text-[15px] leading-tight truncate">{campus.short || collegeName}</span>
                {campus.area && <span className="hidden sm:block text-[11px] text-[color:var(--c-faint)] truncate">{campus.area}</span>}
              </span>
            </a>
          </div>

          <nav aria-label="College sections" className="hidden md:flex items-center gap-6 text-sm font-medium text-[color:var(--c-muted)]">
            {nav.map(([label, href]) => (
              <a key={href} href={href} className="hover:text-[var(--dt)] transition-colors">{label}</a>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {upcoming.length > 0 && (
              <a href="#events" className={`${btn} hidden sm:inline-flex bg-[var(--d)] text-white hover:brightness-110 !py-2 !px-4 !text-xs`}>
                Explore Events
              </a>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main id="top">
        {/* Clean Balanced Hero */}
        <section className="max-w-6xl mx-auto px-4 sm:px-8 pt-6 pb-10 sm:pt-10 sm:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-6 lg:gap-10 items-center">
            <div className="min-w-0 order-2 lg:order-1">
              <div className="flex flex-wrap items-center gap-2 mb-3.5">
                {organizer.verificationStatus === "APPROVED" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--c-line2)] bg-[color:var(--c-card)] px-3 py-1 text-xs font-semibold text-[var(--dt)]">
                    <BadgeCheck className="w-3.5 h-3.5" /> Verified Campus
                  </span>
                )}
                {campus.area && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[color:var(--c-soft)] px-3 py-1 text-xs font-medium text-[color:var(--c-muted)]">
                    <MapPin className="w-3.5 h-3.5 text-[var(--dt)]" /> {campus.area}
                  </span>
                )}
              </div>

              <h1 className="font-anton text-[28px] sm:text-[38px] lg:text-[46px] leading-[1.06] tracking-tight text-balance">
                {collegeName}
              </h1>
              <p className="mt-3.5 max-w-[50ch] text-[15px] sm:text-[16.5px] leading-relaxed text-[color:var(--c-muted)]">
                {tagline}
              </p>

              <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap gap-3">
                <a href="#events" className={`${btn} bg-[var(--d)] text-white hover:brightness-110 w-full sm:w-auto`}>
                  {upcoming.length === 0 && showcaseEvents.length > 0 ? "See events hosted here" : "See upcoming events"}
                </a>
              </div>

              <dl className="mt-7 grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 sm:gap-3">
                {[
                  upcoming.length === 0 && showcaseEvents.length > 0
                    ? { label: "Events hosted", value: showcaseEvents.length, show: true }
                    : { label: "Live events", value: upcoming.length, show: true },
                  { label: "Categories", value: categoryCount, show: categoryCount > 1 },
                  { label: "Past events", value: pastEvents.length, show: pastEvents.length > 0 },
                  { label: "Registrations", value: totalRegistrations, show: totalRegistrations >= 25 },
                ]
                  .filter((x) => x.show)
                  .map((x) => (
                    <div key={x.label} className="rounded-2xl border border-[color:var(--c-line)] bg-[color:var(--c-card)] px-4 py-2.5 min-w-[110px]">
                      <dt className="text-[11.5px] font-medium text-[color:var(--c-faint)]">{x.label}</dt>
                      <dd className="font-anton text-2xl sm:text-[26px] leading-none mt-1 tabular-nums">{x.value}</dd>
                    </div>
                  ))}
              </dl>
            </div>

            <div className="order-1 lg:order-2 space-y-3">
              <div className="relative aspect-[16/10] sm:aspect-[16/9] lg:aspect-[4/3] rounded-3xl overflow-hidden bg-[color:var(--c-thumb)] border border-[color:var(--c-line)] shadow-sm">
                {heroImg ? (
                  <Image src={heroImg} alt={`${collegeName} campus`} fill priority sizes="(min-width:1024px) 45vw, 100vw" className="object-cover" />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-[var(--a)]/20 via-[color:var(--c-soft)] to-transparent flex items-center justify-center">
                    <span className="font-anton text-4xl text-[var(--dt)]/40">{campus.short}</span>
                  </div>
                )}
                {!cms.pageHero && campus.credit && (
                  <a href={campus.credit.url} target="_blank" rel="noopener noreferrer" className="absolute bottom-2.5 right-3 rounded-md bg-black/55 px-2 py-0.5 text-[10px] text-white/85 hover:text-white">
                    {campus.credit.text}
                  </a>
                )}
              </div>

              {next && (
                <Link
                  href={`/events/${next.slug}`}
                  className="rounded-2xl bg-[color:var(--c-card)] p-3.5 border border-[color:var(--c-line)] hover:border-[var(--d)] transition-colors flex gap-3.5 items-center group shadow-sm"
                >
                  <span className="shrink-0 w-12 rounded-xl bg-[var(--a)] text-white text-center py-1.5">
                    <span className="block text-[10.5px] font-bold uppercase">{fmt(next.date, { month: "short" })}</span>
                    <span className="block font-anton text-xl leading-none mt-0.5">{fmt(next.date, { day: "numeric" })}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-[color:var(--c-faint)]">Next at {campus.short}</span>
                    <span className="block text-sm font-bold leading-snug truncate group-hover:text-[var(--dt)] transition-colors">{next.title}</span>
                  </span>
                  <span className="shrink-0 text-xs font-bold text-[var(--dt)] inline-flex items-center gap-1">
                    View <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Events */}
        <section id="events" className="scroll-mt-20 bg-[color:var(--c-soft)] border-y border-[color:var(--c-line)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-10 sm:py-14">
            {(upcoming.length > 0 || showcaseEvents.length === 0) && (
              <>
                <div className="flex flex-wrap items-end justify-between gap-3 mb-7">
                  <div>
                    <h2 className="font-anton text-[26px] sm:text-[34px] leading-tight">Upcoming events</h2>
                    <p className="text-sm text-[color:var(--c-muted)] mt-1">{upcoming.length} open for registration</p>
                  </div>
                </div>
                {upcoming.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-[color:var(--c-line2)] bg-[color:var(--c-card)] p-8 sm:p-10 text-center text-sm text-[color:var(--c-faint)]">No events are scheduled right now. Check back soon.</p>
                ) : (
                  <EventTimeline
                    events={upcoming.map((e) => ({
                      id: e.id,
                      slug: e.slug,
                      title: e.title,
                      dateISO: new Date(e.date).toISOString(),
                      category: e.category.name,
                      location: e.location,
                      imageUrl: e.images[0]?.url,
                      externalUrl: externalRegistrationUrl(e.details),
                    }))}
                  />
                )}
              </>
            )}

            {showcaseEvents.length > 0 && (
              <div className={upcoming.length > 0 ? "mt-12 pt-10 border-t border-[color:var(--c-line)]" : ""}>
                <div className="flex flex-wrap items-end justify-between gap-3 mb-7">
                  <div>
                    <h2 className="font-anton text-[26px] sm:text-[34px] leading-tight">Events at {campus.short}</h2>
                    <p className="mt-1 text-sm text-[color:var(--c-muted)]">The kind of competitions, fests and showcases hosted on campus.</p>
                  </div>
                  <p className="text-xs font-semibold text-[color:var(--c-faint)]">{showcaseEvents.length} {showcaseEvents.length === 1 ? "event" : "events"}</p>
                </div>
                <ShowcaseEventGrid
                  events={showcaseEvents.map((evt) => {
                    const d = (evt.details ?? {}) as {
                      basic?: { shortDescription?: string; tags?: string[] };
                      rules?: {
                        eligibility?: string;
                        instructions?: string;
                        judgingCriteria?: string;
                        prizes?: { title: string; cashPrize?: number; goodies?: string }[];
                        faqs?: { question: string; answer: string }[];
                      };
                    };
                    const teamLabel =
                      evt.eventType === "TEAM" && evt.teamMaxSize > 1
                        ? evt.teamMinSize === evt.teamMaxSize
                          ? `Teams of ${evt.teamMinSize}`
                          : `Teams of ${evt.teamMinSize}–${evt.teamMaxSize}`
                        : "Individual";
                    return {
                      id: evt.id,
                      title: evt.title,
                      category: evt.category.name,
                      shortDescription: d.basic?.shortDescription || evt.description,
                      fullDescription: evt.description,
                      location: evt.location,
                      imageUrl: evt.images.find((i) => i.isHero)?.url || evt.images[0]?.url,
                      tags: Array.isArray(d.basic?.tags) ? d.basic.tags : undefined,
                      teamLabel,
                      eligibility: d.rules?.eligibility || undefined,
                      rules: d.rules?.instructions || undefined,
                      judgingCriteria: d.rules?.judgingCriteria || undefined,
                      prizes: Array.isArray(d.rules?.prizes) ? d.rules.prizes : undefined,
                      faqs: Array.isArray(d.rules?.faqs) ? d.rules.faqs : undefined,
                    };
                  })}
                />
              </div>
            )}

            {pastEvents.length > 0 && (
              <div className="mt-10 pt-8 border-t border-[color:var(--c-line)]">
                <h3 className="font-anton text-xl sm:text-2xl mb-4">Past events</h3>
                <ul className="grid sm:grid-cols-2 gap-2.5">
                  {pastEvents.map((evt) => (
                    <li key={evt.id} className="rounded-xl border border-[color:var(--c-line)] bg-[color:var(--c-card)] px-4 py-3 flex justify-between items-center gap-3 text-sm">
                      <span className="font-medium truncate">{evt.title}</span>
                      <span className="text-xs text-[color:var(--c-faint)] shrink-0 tabular-nums">{fmt(evt.date, { month: "short", year: "numeric" })}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* About & Highlights */}
        <section id="about" className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-8 py-10 sm:py-14">
          <div className="rounded-3xl border border-[color:var(--c-line)] bg-[color:var(--c-card)] p-6 sm:p-8 space-y-6">
            <div className="grid md:grid-cols-[0.9fr_1.3fr] gap-4 md:gap-10 items-start">
              <h2 className="font-anton text-[26px] sm:text-[32px] leading-tight">About {campus.short}</h2>
              <p className="text-[15px] sm:text-[16px] leading-relaxed text-[color:var(--c-muted)]">
                {about}
              </p>
            </div>
            {credentials.length > 0 && (
              <div className="pt-5 border-t border-[color:var(--c-line)] grid grid-cols-1 sm:grid-cols-3 gap-3">
                {credentials.map(([a, b]) => (
                  <div key={a} className="flex items-center gap-3 rounded-2xl border border-[color:var(--c-line)] bg-[color:var(--c-soft)] px-4 py-3">
                    <BadgeCheck className="w-5 h-5 text-[var(--a)] shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <span className="block font-bold text-sm leading-tight truncate">{a}</span>
                      <span className="block text-xs text-[color:var(--c-faint)] truncate">{b}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Gallery */}
        {gallery.length > 0 && (
          <section id="gallery" className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-8 pb-10 sm:pb-14">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
              <h2 className="font-anton text-[26px] sm:text-[32px] leading-tight">Event gallery</h2>
              <a href="#events" className="text-sm font-semibold text-[var(--dt)] hover:underline underline-offset-2">See the schedule</a>
            </div>
            <ul className="grid grid-cols-2 md:grid-cols-4 auto-rows-[140px] sm:auto-rows-[180px] gap-3">
              {gallery.map((g, i) => (
                <li key={g.url} className={i === 0 ? "col-span-2 row-span-2" : i === 3 || (i === 6 && gallery.length === 7) ? "md:col-span-2" : ""}>
                  <Link href={`/events/${g.slug}`} className="group relative block h-full overflow-hidden rounded-2xl bg-[color:var(--c-thumb)] border border-[color:var(--c-line)] focus-visible:outline-2 focus-visible:outline-offset-2">
                    <Image
                      src={g.url}
                      alt={`${g.title} at ${collegeName}`}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                      sizes={i === 0 ? "(min-width:768px) 50vw, 100vw" : "(min-width:768px) 25vw, 50vw"}
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3 md:p-4 pt-12 text-white">
                      <span className="block text-[11px] text-white/80">{g.category}</span>
                      <span className={`block font-bold leading-snug line-clamp-2 ${i === 0 ? "text-base md:text-lg" : "text-[13px]"}`}>{g.title}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Team */}
        {team.length > 0 && (
          <section id="team" className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-8 pb-10 sm:pb-14">
            <div className="flex flex-wrap items-end justify-between gap-2 mb-5">
              <div>
                <h2 className="font-anton text-[26px] sm:text-[32px] leading-tight">Organizers</h2>
                <p className="text-sm text-[color:var(--c-muted)] mt-0.5">Official student committees &amp; campus leads</p>
              </div>
            </div>
            <ul
              className={`grid gap-3.5 ${
                team.length === 1
                  ? "grid-cols-1 max-w-xl"
                  : team.length === 2
                    ? "grid-cols-1 sm:grid-cols-2"
                    : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
              }`}
            >
              {team.map((t, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-[color:var(--c-line)] bg-[color:var(--c-card)] p-4 sm:p-5 shadow-sm"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="relative w-12 h-12 rounded-2xl overflow-hidden shrink-0 bg-gradient-to-br from-[var(--a)]/20 to-[var(--d)]/10 border border-[color:var(--c-line2)] text-[var(--dt)] flex items-center justify-center font-anton text-lg">
                      {t.img ? <Image src={t.img} alt="" fill className="object-cover" sizes="48px" /> : t.name.charAt(0)}
                    </span>
                    <div className="min-w-0">
                      <span className="block font-bold text-sm sm:text-[15px] leading-snug truncate">{t.name}</span>
                      <span className="block text-xs text-[color:var(--c-muted)] truncate mt-0.5">
                        {[t.role, t.department].filter(Boolean).join(" · ")}
                      </span>
                    </div>
                  </div>
                  {t.verified && (
                    <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[color:var(--c-soft)] border border-[color:var(--c-line)] px-2.5 py-1 text-[11px] font-semibold text-[var(--dt)]">
                      <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      Verified
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Contact */}
        <section id="contact" className="scroll-mt-20 bg-[color:var(--c-soft)] border-t border-[color:var(--c-line)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-10 sm:py-14 grid lg:grid-cols-[1fr_1.25fr] gap-8 items-start">
            <div className="rounded-3xl border border-[color:var(--c-line)] bg-[color:var(--c-card)] p-6 space-y-5">
              <h2 className="font-anton text-[26px] sm:text-[30px] leading-tight">Campus contact</h2>
              <ul className="space-y-4 text-sm">
                <li className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-xl bg-[color:var(--c-soft)] border border-[color:var(--c-line)] flex items-center justify-center shrink-0 text-[var(--dt)]">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <div>
                    <span className="font-semibold block">{collegeName}</span>
                    <span className="text-xs text-[color:var(--c-faint)]">{[campus.area, state].filter(Boolean).join(", ")}</span>
                  </div>
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-[color:var(--c-soft)] border border-[color:var(--c-line)] flex items-center justify-center shrink-0 text-[var(--dt)]">
                    <Mail className="w-4 h-4" />
                  </span>
                  <a href={`mailto:${organizer.user.email}`} className="font-medium hover:text-[var(--dt)] break-all">{organizer.user.email}</a>
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-[color:var(--c-soft)] border border-[color:var(--c-line)] flex items-center justify-center shrink-0 text-[var(--dt)]">
                    <BookOpen className="w-4 h-4" />
                  </span>
                  <span className="text-[color:var(--c-muted)]">{organizer.department}</span>
                </li>
                {site && (
                  <li className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-xl bg-[color:var(--c-soft)] border border-[color:var(--c-line)] flex items-center justify-center shrink-0 text-[var(--dt)]">
                      <Globe className="w-4 h-4" />
                    </span>
                    <a href={site} target="_blank" rel="noopener noreferrer" className="font-medium hover:text-[var(--dt)] break-all">{siteHost}</a>
                  </li>
                )}
              </ul>
              {(organizer.instagram || organizer.linkedin) && (
                <div className="pt-3 border-t border-[color:var(--c-line)] flex items-center gap-2.5">
                  {organizer.instagram && (
                    <a href={`https://instagram.com/${organizer.instagram}`} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="w-9 h-9 rounded-xl border border-[color:var(--c-line)] bg-[color:var(--c-soft)] flex items-center justify-center text-[color:var(--c-muted)] hover:text-[var(--dt)] hover:border-[var(--d)] transition-colors">
                      <Instagram className="w-4 h-4" />
                    </a>
                  )}
                  {organizer.linkedin && (
                    <a href={organizer.linkedin.startsWith("http") ? organizer.linkedin : `https://linkedin.com/in/${organizer.linkedin}`} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="w-9 h-9 rounded-xl border border-[color:var(--c-line)] bg-[color:var(--c-soft)] flex items-center justify-center text-[color:var(--c-muted)] hover:text-[var(--dt)] hover:border-[var(--d)] transition-colors">
                      <Linkedin className="w-4 h-4" />
                    </a>
                  )}
                </div>
              )}
            </div>

            <iframe
              title={`Map of ${collegeName}`}
              src={`https://maps.google.com/maps?q=${mapQuery}&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-72 lg:h-full min-h-[300px] rounded-3xl border border-[color:var(--c-line)] bg-[color:var(--c-card)]"
            />
          </div>
        </section>
      </main>

      {/* Footer: small co-brand strip */}
      <footer className="bg-[color:var(--c-footer)] text-white/80 border-t-2 border-[var(--a)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <div className="flex items-center gap-3">
            <span className="relative w-10 h-10 rounded-xl bg-white shrink-0 flex items-center justify-center text-black font-anton text-base overflow-hidden">
              {logo ? <Image src={logo} alt={`${collegeName} logo`} fill className="object-contain p-1" sizes="40px" /> : campus.short.charAt(0)}
            </span>
            <span className="font-anton text-xl text-white/40 leading-none" aria-hidden="true">×</span>
            <Link href="/" aria-label="CollegeEvent home" className="flex items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
              <Image src="/logo-mark.png" alt="" width={32} height={32} className="logo-mark-on-dark w-8 h-8" />
              <span className="font-anton text-lg text-white tracking-tight">CollegeEvent</span>
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

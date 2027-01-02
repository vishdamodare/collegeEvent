import { isUnlimited } from "@/lib/event-flags";
import { getHomeEvents, getCategoryRecommendations, getDynamicColleges, getStudentHomeContext } from "@/actions/events";
import { HomeClient } from "./HomeClient";
import { AboutSection } from "@/components/home/AboutSection";
import { Footer } from "@/components/layout/Footer";
import { format } from "date-fns";
import type { Event } from "@/types";
import { unstable_cache } from "next/cache";
import { appUrl } from "@/lib/app-url";
import { campusFor } from "@/lib/campuses";
import QRCode from "qrcode";

// The QR in the hero's phone mock links to the site itself. Computed once per server instance.
const siteQr = QRCode.toDataURL(appUrl, { margin: 1, width: 400, errorCorrectionLevel: "M" });

// Same for every visitor, and getDynamicColleges scans all organizers/events/registrations:
// cache for 1h so most refreshes skip those DB round trips (revalidatePath("/") clears it on mutations).
// Keyed by commit: Vercel's data cache survives deployments, so without this a deploy keeps serving the previous
// deploy's cached (possibly differently shaped) data until the cache lapses.
const cacheKey = process.env.VERCEL_GIT_COMMIT_SHA ?? "dev";
const getCachedColleges = unstable_cache(getDynamicColleges, ["home-colleges", cacheKey], { revalidate: 3600 });

// Badge color map based on category
const badgeMap: Record<string, string> = {
  hackathons: "b-blue",
  sports: "b-green",
  technical: "b-cyan",
  music: "b-pink",
  dance: "b-purple",
  gaming: "b-cyan",
  startup: "b-orange",
  robotics: "b-blue",
  ai: "b-cyan",
};

// Category color to glow map
function colorToGlow(color: string | null): string {
  if (!color) return "rgba(var(--lime-rgb),.4)";
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  return `rgba(${r},${g},${b},.4)`;
}

/**
 * The homepage, rendered two ways (src/proxy.ts picks one per request):
 * personal=false → app/page.tsx, no session read, cached for every logged-out visitor (ISR, 60s)
 * personal=true  → app/home-live/page.tsx, per-request, student recommendations
 */
export async function HomePage({ personal }: { personal: boolean }) {
  const [dbEvents, dbCategories, dbColleges, qr, studentContext] = await Promise.all([
    getHomeEvents(personal, 24),
    getCategoryRecommendations(personal),
    getCachedColleges(),
    siteQr,
    personal ? getStudentHomeContext() : Promise.resolve(null),
  ]);

  const savedSet = new Set(studentContext?.savedIds ?? []);
  const registeredSet = new Set(studentContext?.registeredIds ?? []);

  // Map database events to the format home components expect
  const events: Event[] = dbEvents.map((ev) => {
    const heroImg = ev.images.find((i) => i.isHero)?.url || ev.images[0]?.url || "";
    const campus = campusFor(ev.organizer.organizerProfile?.college);
    const locationParts = ev.location.split(",");
    const college =
      campus?.short ??
      ev.organizer.organizerProfile?.college ??
      (locationParts.length > 1 ? locationParts.slice(1).join(",").trim() : "Campus");
    const venue = ev.location;

    return {
      id: ev.id,
      title: ev.title,
      cat: ev.category.name.toUpperCase(),
      categorySlug: ev.category.slug,
      college,
      venue,
      date: format(new Date(ev.date), "MMM d"),
      participants: isUnlimited(ev.capacity) ? "Open to all" : `${ev.capacity.toLocaleString()}+`,
      prize: "",
      img: heroImg,
      sub: ev.description,
      badge: badgeMap[ev.category.slug] || "b-blue",
      slug: ev.slug,
      dateISO: new Date(ev.date).toISOString(),
      priceLabel: ev.priceLabel,
      isFree: ev.isFree,
      isThisWeek: ev.isThisWeek,
      eventType: ev.eventType,
      teamMinSize: ev.teamMinSize,
      teamMaxSize: ev.teamMaxSize,
      seatsLeft: ev.seatsLeft,
      hideSeats: ev.hideSeats,
      registrationCount: ev._count.registrations,
      verified: ev.organizer.organizerProfile?.verificationStatus === "APPROVED",
      organizerName: ev.organizer.organizerProfile?.college || ev.organizer.name,
      isSaved: savedSet.has(ev.id),
      isRegistered: registeredSet.has(ev.id),
    };
  });

  // Map database categories to the format CategoryGrid / Discovery expects
  const categories = dbCategories.map((cat) => ({
    name: cat.name,
    count: `${cat.liveEvents} event${cat.liveEvents !== 1 ? "s" : ""}`,
    icon: cat.slug,
    glow: colorToGlow(cat.color),
    slug: cat.slug,
    nearestCity: cat.nearestCity,
    trending: cat.trending,
  }));

  // Organization + WebSite JSON-LD is emitted site-wide by app/layout.tsx
  return (
    <HomeClient
      events={events}
      categories={categories}
      colleges={dbColleges}
      qr={qr}
      aboutSection={<AboutSection />}
      footer={<Footer />}
      studentContext={studentContext}
    />
  );
}

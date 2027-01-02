import { unstable_cache, updateTag } from "next/cache";
import { EventStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getDynamicColleges } from "@/actions/events";
import { allCampuses } from "@/lib/colleges";
import { campusFor } from "@/lib/campuses";
import { isEventExpired } from "@/lib/event-flags";
import {
  buildCollegeAliases,
  classifyPrimaryCategory,
  parseSearchQuery,
  rankSearchColleges,
  rankSearchEvents,
  type RankedCollegeResult,
  type RankedEventResult,
  type SearchableCollegeInput,
  type SearchableEventInput,
} from "@/lib/search-engine";
import { normalize } from "@/lib/fuzzy";

interface SearchCorpus {
  events: SearchableEventInput[];
  colleges: SearchableCollegeInput[];
  categories: Array<{ name: string; slug: string }>;
  locations: string[];
}

const cacheKey = process.env.VERCEL_GIT_COMMIT_SHA ?? "dev";

const getCachedCollegesForSearch = unstable_cache(
  () => getDynamicColleges(),
  ["search-dynamic-colleges", cacheKey],
  { revalidate: 3600, tags: ["search-corpus", "events"] },
);

const loadSearchCorpus = unstable_cache(
  async (): Promise<SearchCorpus> => {
    const [dbEvents, dynamicColleges, campuses, dbCategories] = await Promise.all([
      prisma.event.findMany({
        where: { status: EventStatus.PUBLISHED },
        orderBy: { date: "asc" },
        take: 1500,
        select: {
          id: true,
          slug: true,
          title: true,
          description: true,
          date: true,
          location: true,
          capacity: true,
          isClosed: true,
          status: true,
          eventType: true,
          details: true,
          category: { select: { id: true, name: true, slug: true, color: true } },
          images: { orderBy: [{ isHero: "desc" }, { createdAt: "asc" }], select: { url: true }, take: 1 },
          organizer: {
            select: {
              name: true,
              organizerProfile: { select: { college: true } },
            },
          },
          _count: {
            select: { registrations: { where: { status: { not: "CANCELLED" } } } },
          },
        },
      }),
      getCachedCollegesForSearch(),
      allCampuses(),
      prisma.category.findMany({
        where: { isArchived: false },
        select: { name: true, slug: true },
        orderBy: { name: "asc" },
      }),
    ]);

    const campusMap = new Map(campuses.map((c) => [c.slug, c]));
    const locationSet = new Set<string>();

    const events: SearchableEventInput[] = dbEvents.map((e) => {
      const rawCollege = e.organizer.organizerProfile?.college?.trim() ?? "";
      const campus = campusFor(rawCollege, campuses);
      const aliases = campus ? buildCollegeAliases(campus.name, campus.short, campus.match.source) : buildCollegeAliases(rawCollege);

      if (campus?.city) locationSet.add(campus.city);

      return {
        id: e.id,
        slug: e.slug,
        title: e.title,
        description: e.description,
        date: e.date.toISOString(),
        location: e.location,
        capacity: e.capacity,
        isClosed: e.isClosed,
        status: e.status,
        eventType: e.eventType,
        details: e.details,
        category: e.category,
        images: e.images,
        organizerName: e.organizer.name,
        collegeName: campus?.name ?? (rawCollege || e.organizer.name),
        campusSlug: campus?.slug ?? null,
        campusShort: campus?.short ?? null,
        campusCity: campus?.city ?? null,
        campusState: campus?.state ?? null,
        campusAliases: aliases,
        registeredCount: e._count.registrations,
      };
    });

    const nowMs = Date.now();
    const activeByCollege = new Map<string, number>();
    for (const ev of events) {
      if (ev.campusSlug && ev.status === "PUBLISHED" && !isEventExpired(ev, ev.details, nowMs)) {
        activeByCollege.set(ev.campusSlug, (activeByCollege.get(ev.campusSlug) ?? 0) + 1);
      }
    }

    const colleges: SearchableCollegeInput[] = dynamicColleges.map((c) => {
      const full = campusMap.get(c.slug);
      const credentials = full?.brand?.credentials?.flat() ?? [];
      const aliases = buildCollegeAliases(c.name, c.short, full?.match.source);
      const city = full?.city ?? "";
      const state = full?.state ?? "";
      const area = full?.area || c.loc || "";
      if (city) locationSet.add(city);

      return {
        slug: c.slug,
        name: c.name,
        short: c.short,
        area,
        city,
        state,
        img: c.img,
        logo: c.logo,
        activeEvents: activeByCollege.get(c.slug) ?? 0,
        totalEvents: c.totalEvents,
        categories: c.categories ? c.categories.split(",").map((s) => s.trim()).filter(Boolean) : [],
        credentials,
        aliases,
      };
    });

    return {
      events,
      colleges,
      categories: dbCategories,
      locations: Array.from(locationSet).sort(),
    };
  },
  ["platform-search-corpus", cacheKey],
  { revalidate: 60, tags: ["search-corpus"] },
);

/** Invalidate the cached search corpus whenever events, registrations, or colleges change. */
export function invalidateSearchCache() {
  try {
    updateTag("search-corpus");
  } catch {
    // Safe no-op outside Next.js request/action context (e.g. standalone scripts)
  }
}

export interface PlatformSearchResponse {
  query: string;
  primaryCategory: "events" | "colleges";
  wantsCollege: boolean;
  wantsEvent: boolean;
  events: RankedEventResult[];
  colleges: RankedCollegeResult[];
  totalEvents: number;
  totalColleges: number;
  suggestions: {
    categories: Array<{ name: string; slug: string }>;
    locations: string[];
  };
}

export async function runPlatformSearch(
  rawQuery: string,
  options?: {
    eventLimit?: number;
    eventPage?: number;
    collegeLimit?: number;
    collegePage?: number;
  },
): Promise<PlatformSearchResponse> {
  const parsed = parseSearchQuery(rawQuery);
  if (!parsed.normalized) {
    return {
      query: "",
      primaryCategory: "events",
      wantsCollege: false,
      wantsEvent: false,
      events: [],
      colleges: [],
      totalEvents: 0,
      totalColleges: 0,
      suggestions: { categories: [], locations: [] },
    };
  }

  const corpus = await loadSearchCorpus();
  const nowMs = Date.now();

  const knownCollegeAcronyms = new Set<string>();
  const nonAcronymWords = new Set<string>([
    "india",
    "college",
    "school",
    "univ",
    "mumbai",
    "pune",
    "delhi",
    "bengaluru",
    "bangalore",
    "chennai",
    "maharashtra",
    "karnataka",
    ...corpus.locations.map((l) => normalize(l)),
    ...corpus.colleges.flatMap((c) => [normalize(c.city), normalize(c.state)].filter(Boolean)),
  ]);
  for (const c of corpus.colleges) {
    for (const a of c.aliases ?? []) {
      if (a.length >= 2 && a.length <= 6 && !nonAcronymWords.has(a)) {
        knownCollegeAcronyms.add(a);
      }
    }
  }

  const allEvents = rankSearchEvents(corpus.events, parsed, nowMs, knownCollegeAcronyms);
  const allColleges = rankSearchColleges(corpus.colleges, parsed, knownCollegeAcronyms);
  const primaryCategory = classifyPrimaryCategory(parsed, allEvents, allColleges);

  const eventLimit = Math.min(50, Math.max(1, options?.eventLimit ?? 12));
  const eventPage = Math.max(1, options?.eventPage ?? 1);
  const collegeLimit = Math.min(50, Math.max(1, options?.collegeLimit ?? 12));
  const collegePage = Math.max(1, options?.collegePage ?? 1);

  const eStart = (eventPage - 1) * eventLimit;
  const cStart = (collegePage - 1) * collegeLimit;

  const matchingCategories = corpus.categories
    .filter((cat) => {
      const nCat = normalize(cat.name);
      return parsed.tokens.some((t) => t.length >= 2 && (nCat.includes(t) || t.includes(nCat)));
    })
    .slice(0, 4);

  const matchingLocations = corpus.locations
    .filter((loc) => {
      const nLoc = normalize(loc);
      return parsed.tokens.some((t) => t.length >= 2 && (nLoc.includes(t) || t.includes(nLoc)));
    })
    .slice(0, 4);

  return {
    query: parsed.raw,
    primaryCategory,
    wantsCollege: parsed.wantsCollege,
    wantsEvent: parsed.wantsEvent,
    events: allEvents.slice(eStart, eStart + eventLimit),
    colleges: allColleges.slice(cStart, cStart + collegeLimit),
    totalEvents: allEvents.length,
    totalColleges: allColleges.length,
    suggestions: {
      categories: matchingCategories,
      locations: matchingLocations,
    },
  };
}

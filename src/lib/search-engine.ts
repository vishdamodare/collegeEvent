import { normalize, scoreItem, type FuzzyField } from "@/lib/fuzzy";
import { getEventLifecycleStatus, isUnlimited, type EventLifecycleStatus } from "@/lib/event-flags";

export interface SearchableEventInput {
  id: string;
  slug: string;
  title: string;
  description: string;
  date: Date | string;
  location: string;
  capacity: number;
  isClosed: boolean;
  status: string;
  eventType: string;
  details: unknown;
  category: { id: string; name: string; slug: string; color: string | null };
  images: Array<{ url: string }>;
  organizerName: string;
  collegeName: string;
  campusSlug?: string | null;
  campusShort?: string | null;
  campusCity?: string | null;
  campusState?: string | null;
  campusAliases?: string[];
  registeredCount: number;
  hideSeats?: boolean;
}

export interface SearchableCollegeInput {
  slug: string;
  name: string;
  short: string;
  area: string;
  city: string;
  state: string;
  img?: string;
  logo?: string;
  activeEvents: number;
  totalEvents: number;
  categories?: string[];
  credentials?: string[];
  aliases?: string[];
}

export type EventRegistrationBadge = "OPEN" | "EXTERNAL" | "FULL" | "CLOSED" | "EXPIRED";

export interface RankedEventResult {
  id: string;
  slug: string;
  title: string;
  date: string;
  location: string;
  imageUrl: string | null;
  categoryName: string;
  categorySlug: string;
  categoryColor: string | null;
  collegeName: string;
  campusSlug: string | null;
  organizerName: string;
  lifecycle: EventLifecycleStatus;
  isExpired: boolean;
  registrationStatus: EventRegistrationBadge;
  externalUrl: string | null;
  isFree: boolean;
  eventType: string;
  capacity: number;
  registeredCount: number;
  hideSeats: boolean;
  score: number;
}

export interface RankedCollegeResult {
  slug: string;
  name: string;
  short: string;
  area: string;
  city: string;
  state: string;
  img: string | null;
  logo: string | null;
  activeEvents: number;
  totalEvents: number;
  score: number;
}

export interface ParsedSearchQuery {
  raw: string;
  normalized: string;
  effectiveQuery: string;
  tokens: string[];
  wantsCollege: boolean;
  wantsEvent: boolean;
  wantsNearMe: boolean;
  isBrowseIntent: boolean;
}

const FILLER_WORDS = new Set([
  "in",
  "at",
  "on",
  "for",
  "of",
  "the",
  "a",
  "an",
  "and",
  "or",
  "with",
  "by",
  "to",
  "from",
  "near",
  "me",
  "around",
  "all",
  "find",
  "show",
  "list",
  "best",
  "top",
  "upcoming",
  "live",
  "nearby",
]);

const COLLEGE_INTENT_WORDS = new Set([
  "college",
  "colleges",
  "university",
  "universities",
  "institute",
  "institutes",
  "campus",
  "campuses",
]);

const EVENT_INTENT_WORDS = new Set([
  "event",
  "events",
  "hackathon",
  "hackathons",
  "workshop",
  "workshops",
  "fest",
  "fests",
  "festival",
  "festivals",
  "competition",
  "competitions",
  "contest",
  "contests",
  "seminar",
  "seminars",
  "conference",
  "conferences",
  "bootcamp",
  "bootcamps",
  "meetup",
  "meetups",
  "talk",
  "talks",
  "webinar",
  "webinars",
  "ideathon",
  "buildathon",
  "challenge",
  "challenges",
  "cultural",
  "technical",
  "coding",
  "programming",
  "robotics",
  "sports",
  "gaming",
  "music",
  "dance",
  "quiz",
  "startup",
]);

const ACRONYM_SKIP = new Set(["of", "and", "for", "the", "in", "at", "on", "to", "by"]);

/** Derive standard acronyms and alias tokens from a college name, short label, and optional regex source. */
export function buildCollegeAliases(name: string, short?: string, matchSource?: string): string[] {
  const aliases = new Set<string>();
  const words = normalize(name).split(" ").filter(Boolean);
  if (words.length >= 2) {
    const initials = words.filter((w) => !ACRONYM_SKIP.has(w)).map((w) => w[0]).join("");
    if (initials.length >= 2) aliases.add(initials);
    const allInitials = words.map((w) => w[0]).join("");
    if (allInitials.length >= 2) aliases.add(allInitials);
  }
  if (short) {
    for (const part of normalize(short).split(" ")) {
      if (part.length >= 2) aliases.add(part);
    }
  }
  if (matchSource) {
    const tokens = matchSource
      .replace(/\\b|\\s\*|\(\?![^)]*\)/g, " ")
      .split(/[|()[\]^$\\/+*?.\s]+/)
      .map((t) => normalize(t))
      .filter((t) => t.length >= 2 && t.length <= 14);
    for (const t of tokens) aliases.add(t);
  }
  return Array.from(aliases);
}

/** Parse a raw user query into intent flags + cleaned tokens for accurate matching. */
export function parseSearchQuery(rawQuery: string): ParsedSearchQuery {
  const raw = rawQuery.trim().slice(0, 120);
  const normalized = normalize(raw);
  if (!normalized) {
    return {
      raw,
      normalized: "",
      effectiveQuery: "",
      tokens: [],
      wantsCollege: false,
      wantsEvent: false,
      wantsNearMe: false,
      isBrowseIntent: false,
    };
  }

  const rawTokens = normalized.split(" ").filter(Boolean);
  let wantsCollege = false;
  let wantsEvent = false;
  const wantsNearMe = /\b(near\s+me|nearby)\b/i.test(raw);

  const kept: string[] = [];
  for (const tok of rawTokens) {
    if (COLLEGE_INTENT_WORDS.has(tok)) {
      wantsCollege = true;
      continue;
    }
    if (tok === "event" || tok === "events") {
      wantsEvent = true;
      continue;
    }
    if (EVENT_INTENT_WORDS.has(tok)) {
      wantsEvent = true;
    }
    if (FILLER_WORDS.has(tok)) continue;
    kept.push(tok);
  }

  const effectiveQuery = kept.join(" ");
  const isBrowseIntent = kept.length === 0 && (wantsCollege || wantsEvent);

  return {
    raw,
    normalized,
    effectiveQuery,
    tokens: kept,
    wantsCollege,
    wantsEvent,
    wantsNearMe,
    isBrowseIntent,
  };
}

type EventDetailsShape = {
  basic?: { tags?: string[]; description?: string };
  venue?: { venueType?: string; venueLocation?: string; address?: string };
  schedule?: { registrationCloses?: string; end?: string };
  registration?: { externalUrl?: string; hideSeats?: boolean; isTeam?: boolean };
  pricing?: { isFree?: boolean };
} | null | undefined;

function getRegistrationBadge(
  e: SearchableEventInput,
  d: EventDetailsShape,
  lifecycle: EventLifecycleStatus,
  nowMs: number,
): { badge: EventRegistrationBadge; externalUrl: string | null } {
  const rawExt = d?.registration?.externalUrl;
  const externalUrl = rawExt && /^https?:\/\//i.test(rawExt) ? rawExt : null;

  if (lifecycle === "EXPIRED" || lifecycle === "CANCELLED") {
    return { badge: "EXPIRED", externalUrl };
  }
  const closesAt = d?.schedule?.registrationCloses ? new Date(d.schedule.registrationCloses).getTime() : NaN;
  if (e.isClosed || (!Number.isNaN(closesAt) && nowMs > closesAt)) {
    return { badge: "CLOSED", externalUrl };
  }
  const hideSeats = Boolean(e.hideSeats ?? d?.registration?.hideSeats);
  if (!hideSeats && !isUnlimited(e.capacity) && e.registeredCount >= e.capacity) {
    return { badge: "FULL", externalUrl };
  }
  return { badge: externalUrl ? "EXTERNAL" : "OPEN", externalUrl };
}

function eventFields(e: SearchableEventInput, d: EventDetailsShape): FuzzyField[] {
  const tags = Array.isArray(d?.basic?.tags) ? d.basic.tags.join(" ") : "";
  const venueExtra = [d?.venue?.venueLocation, d?.venue?.address, d?.venue?.venueType].filter(Boolean).join(" ");
  const typeWords = [
    e.eventType === "TEAM" ? "team competition group" : "individual solo",
    d?.pricing?.isFree === false ? "paid ticket" : "free",
    e.category.name,
  ].join(" ");
  const collegeAliases = e.campusAliases?.join(" ") ?? "";

  return [
    { text: e.title, weight: 3.0 },
    { text: e.collegeName, weight: 2.2 },
    { text: e.campusShort, weight: 2.2 },
    { text: collegeAliases, weight: 2.0 },
    { text: e.category.name, weight: 1.8 },
    { text: tags, weight: 1.6 },
    { text: e.location, weight: 1.5 },
    { text: [e.campusCity, e.campusState].filter(Boolean).join(" "), weight: 1.5 },
    { text: venueExtra, weight: 1.3 },
    { text: typeWords, weight: 1.1 },
    { text: e.organizerName, weight: 1.1 },
    { text: d?.basic?.description, weight: 0.7 },
    { text: e.description, weight: 0.5 },
  ];
}

/** Rank published events for a parsed query, always placing upcoming/ongoing above expired. */
export function rankSearchEvents(
  events: SearchableEventInput[],
  parsed: ParsedSearchQuery,
  nowMs: number = Date.now(),
  knownCollegeAcronyms?: Set<string>,
): RankedEventResult[] {
  const q = parsed.effectiveQuery;
  const scored: RankedEventResult[] = [];
  const queryAcronyms = knownCollegeAcronyms
    ? parsed.tokens.filter((t) => t.length >= 2 && t.length <= 6 && knownCollegeAcronyms.has(t))
    : [];

  for (const e of events) {
    const d = e.details as EventDetailsShape;
    const lifecycle = getEventLifecycleStatus(e, e.details, nowMs);
    const isExpired = lifecycle === "EXPIRED" || lifecycle === "CANCELLED";
    const { badge, externalUrl } = getRegistrationBadge(e, d, lifecycle, nowMs);

    let score = 1;
    if (q) {
      // Prevent short college acronym collisions (e.g. "iitb" matching "iitm" via 1-edit distance)
      if (queryAcronyms.length > 0) {
        const hayWords = new Set([
          ...normalize(e.title).split(" "),
          ...normalize(e.collegeName).split(" "),
          ...normalize(e.campusShort ?? "").split(" "),
          ...(e.campusAliases ?? []),
        ]);
        const hasExactAcronym = queryAcronyms.every((acr) => hayWords.has(acr));
        if (!hasExactAcronym) continue;
      }

      score = scoreItem(q, eventFields(e, d));
      if (score <= 0) continue;

      const normTitle = normalize(e.title);
      if (normTitle === q) score += 4.0;
      else if (normTitle.startsWith(q)) score += 2.0;

      const normCollege = normalize(e.collegeName);
      const normShort = normalize(e.campusShort ?? "");
      if (normCollege === q || normShort === q || e.campusAliases?.includes(q)) {
        score += 1.4;
      }
    } else if (!parsed.isBrowseIntent) {
      continue;
    }

    if (!isExpired && (badge === "OPEN" || badge === "EXTERNAL")) {
      score += 0.35;
    }

    scored.push({
      id: e.id,
      slug: e.slug,
      title: e.title,
      date: new Date(e.date).toISOString(),
      location: e.location,
      imageUrl: e.images[0]?.url ?? null,
      categoryName: e.category.name,
      categorySlug: e.category.slug,
      categoryColor: e.category.color,
      collegeName: e.collegeName,
      campusSlug: e.campusSlug ?? null,
      organizerName: e.organizerName,
      lifecycle,
      isExpired,
      registrationStatus: badge,
      externalUrl,
      isFree: d?.pricing?.isFree !== false,
      eventType: e.eventType,
      capacity: e.capacity,
      registeredCount: e.registeredCount,
      hideSeats: Boolean(e.hideSeats ?? d?.registration?.hideSeats),
      score,
    });
  }

  scored.sort((a, b) => {
    if (a.isExpired !== b.isExpired) return a.isExpired ? 1 : -1;
    if (b.score !== a.score) return b.score - a.score;
    const da = new Date(a.date).getTime();
    const db = new Date(b.date).getTime();
    return a.isExpired ? db - da : da - db;
  });

  return scored;
}

/** Rank colleges for a parsed query, prioritizing exact official names and abbreviations. */
export function rankSearchColleges(
  colleges: SearchableCollegeInput[],
  parsed: ParsedSearchQuery,
  knownCollegeAcronyms?: Set<string>,
): RankedCollegeResult[] {
  const q = parsed.effectiveQuery;
  const scored: RankedCollegeResult[] = [];
  const queryAcronyms = knownCollegeAcronyms
    ? parsed.tokens.filter((t) => t.length >= 2 && t.length <= 6 && knownCollegeAcronyms.has(t))
    : [];

  for (const c of colleges) {
    const aliases = c.aliases ?? buildCollegeAliases(c.name, c.short);
    let score = 1;

    if (q) {
      if (queryAcronyms.length > 0) {
        const hayWords = new Set([
          ...normalize(c.name).split(" "),
          ...normalize(c.short).split(" "),
          ...aliases,
        ]);
        const hasExactAcronym = queryAcronyms.every((acr) => hayWords.has(acr));
        if (!hasExactAcronym) continue;
      }

      const fields: FuzzyField[] = [
        { text: c.name, weight: 3.0 },
        { text: c.short, weight: 2.8 },
        { text: aliases.join(" "), weight: 2.6 },
        { text: [c.area, c.city, c.state].filter(Boolean).join(" "), weight: 1.8 },
        { text: c.credentials?.join(" "), weight: 1.3 },
        { text: c.categories?.join(" "), weight: 1.0 },
      ];
      score = scoreItem(q, fields);
      if (score <= 0) continue;

      const normName = normalize(c.name);
      const normShort = normalize(c.short);
      if (normName === q) score += 4.5;
      else if (normShort === q || aliases.includes(q)) score += 3.8;
      else if (normName.startsWith(q)) score += 2.0;
    } else if (!parsed.isBrowseIntent) {
      continue;
    }

    if (c.activeEvents > 0) score += 0.25;

    scored.push({
      slug: c.slug,
      name: c.name,
      short: c.short,
      area: c.area,
      city: c.city,
      state: c.state,
      img: c.img ?? null,
      logo: c.logo ?? null,
      activeEvents: c.activeEvents,
      totalEvents: c.totalEvents,
      score,
    });
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      b.activeEvents - a.activeEvents ||
      b.totalEvents - a.totalEvents ||
      a.name.localeCompare(b.name),
  );

  return scored;
}

/** Decide whether Events or Colleges should be displayed first for the given query. */
export function classifyPrimaryCategory(
  parsed: ParsedSearchQuery,
  events: RankedEventResult[],
  colleges: RankedCollegeResult[],
): "events" | "colleges" {
  if (colleges.length === 0) return "events";
  if (events.length === 0) return "colleges";
  if (parsed.wantsCollege && !parsed.wantsEvent) return "colleges";
  if (parsed.wantsEvent && !parsed.wantsCollege) return "events";

  const topCollege = colleges[0];
  const topEvent = events[0];
  if (topCollege.score >= topEvent.score + 0.4) return "colleges";
  return "events";
}

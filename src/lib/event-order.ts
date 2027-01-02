import {
  DEFAULT_EVENT_TIMEZONE,
  eventEndsAt,
  formatDayInTimeZone,
  getEventLifecycleStatus,
  isEventExpired,
  resolveEventTimeZone,
  type EventLifecycleStatus,
} from "@/lib/event-flags";

export type ExploreSortBy = "date" | "newest" | "oldest" | "alphabetical";

export interface OrderableEvent {
  id: string;
  status: string;
  isClosed?: boolean;
  date: Date | string;
  createdAt: Date | string;
  title: string;
  location?: string;
  details?: unknown;
}

const toMs = (d: Date | string) => (d instanceof Date ? d.getTime() : new Date(d).getTime());

const LIFECYCLE_PRIORITY: Record<EventLifecycleStatus, number> = {
  ONGOING: 0,
  UPCOMING: 1,
  EXPIRED: 2,
  CANCELLED: 3,
};

/**
 * Global smart ranking comparator:
 * 1. Ongoing events (soonest start first)
 * 2. Upcoming events (nearest start date/time first)
 * 3. Expired / Completed events (most recently ended first)
 * 4. Cancelled events (at the bottom)
 */
export function orderEventsForExplore<T extends OrderableEvent>(
  events: readonly T[],
  sortBy: ExploreSortBy = "date",
  now: number = Date.now(),
): T[] {
  const metaMap = new Map<string, { lifecycle: EventLifecycleStatus; endMs: number }>();
  for (const e of events) {
    metaMap.set(e.id, {
      lifecycle: getEventLifecycleStatus(e, e.details, now),
      endMs: eventEndsAt(e.date, e.details).getTime(),
    });
  }

  return [...events].sort((a, b) => {
    const aMeta = metaMap.get(a.id)!;
    const bMeta = metaMap.get(b.id)!;

    if (sortBy === "date") {
      const rankDiff = LIFECYCLE_PRIORITY[aMeta.lifecycle] - LIFECYCLE_PRIORITY[bMeta.lifecycle];
      if (rankDiff !== 0) return rankDiff;

      if (aMeta.lifecycle === "EXPIRED") {
        return bMeta.endMs - aMeta.endMs || toMs(b.date) - toMs(a.date) || a.title.localeCompare(b.title);
      }
      if (aMeta.lifecycle === "CANCELLED") {
        return toMs(b.date) - toMs(a.date) || a.title.localeCompare(b.title);
      }
      return toMs(a.date) - toMs(b.date) || a.title.localeCompare(b.title);
    }

    // For non-date sorts (newest/oldest/alphabetical), still keep active (ONGOING/UPCOMING) > EXPIRED > CANCELLED
    const aGroup = aMeta.lifecycle === "ONGOING" || aMeta.lifecycle === "UPCOMING" ? 0 : aMeta.lifecycle === "EXPIRED" ? 1 : 2;
    const bGroup = bMeta.lifecycle === "ONGOING" || bMeta.lifecycle === "UPCOMING" ? 0 : bMeta.lifecycle === "EXPIRED" ? 1 : 2;
    if (aGroup !== bGroup) return aGroup - bGroup;

    switch (sortBy) {
      case "newest":
        return toMs(b.createdAt) - toMs(a.createdAt) || toMs(a.date) - toMs(b.date) || a.title.localeCompare(b.title);
      case "oldest":
        return toMs(a.createdAt) - toMs(b.createdAt) || toMs(a.date) - toMs(b.date) || a.title.localeCompare(b.title);
      case "alphabetical":
        return (
          a.title.localeCompare(b.title, undefined, { sensitivity: "base" }) ||
          toMs(a.date) - toMs(b.date)
        );
    }
  });
}

/** Stable partition placing active (ONGOING/UPCOMING) first, then EXPIRED, then CANCELLED (used after search ranking). */
export function partitionExpiredLast<T extends OrderableEvent>(
  events: readonly T[],
  now: number = Date.now(),
): T[] {
  const active: T[] = [];
  const expired: T[] = [];
  const cancelled: T[] = [];
  for (const e of events) {
    const lifecycle = getEventLifecycleStatus(e, e.details, now);
    if (lifecycle === "CANCELLED") cancelled.push(e);
    else if (lifecycle === "EXPIRED") expired.push(e);
    else active.push(e);
  }
  return [...active, ...expired, ...cancelled];
}

/**
 * Homepage priority bucket for active (ONGOING / UPCOMING) events:
 * 0 = Ongoing, 1 = Today, 2 = Tomorrow, 3 = Next 7 days, 4 = Next 30 days, 5 = Later upcoming.
 */
export function getUpcomingPriorityBucket(
  event: Pick<OrderableEvent, "status" | "isClosed" | "date" | "details">,
  now: number = Date.now(),
): number {
  const lifecycle = getEventLifecycleStatus(event, event.details, now);
  if (lifecycle === "ONGOING") return 0;
  if (lifecycle !== "UPCOMING") return 99;

  const tz = resolveEventTimeZone(event.details);
  const startMs = toMs(event.date);
  const todayDay = formatDayInTimeZone(now, tz);
  const tomorrowDay = formatDayInTimeZone(now + 86_400_000, tz);
  const startDay = formatDayInTimeZone(startMs, tz);

  if (startDay === todayDay) return 1;
  if (startDay === tomorrowDay) return 2;
  if (startMs <= now + 7 * 86_400_000) return 3;
  if (startMs <= now + 30 * 86_400_000) return 4;
  return 5;
}

/** Applies Explore & Archive status, timeframe, city, and year filters using unified lifecycle rules. */
export function matchesExploreFilters(
  event: OrderableEvent,
  options: { status?: string; timeframe?: string; city?: string; year?: string; now?: number },
): boolean {
  const now = options.now ?? Date.now();
  const lifecycle = getEventLifecycleStatus(event, event.details, now);
  const expired = isEventExpired(event, event.details, now);
  const { status, timeframe, city, year } = options;

  if (status === "open" && (expired || event.status !== "PUBLISHED")) return false;
  if (status === "completed" && lifecycle !== "EXPIRED") return false;
  if (status === "cancelled" && lifecycle !== "CANCELLED") return false;

  if (city?.trim()) {
    const loc = (event.location ?? "").toLowerCase();
    const target = city.trim().toLowerCase();
    const aliases = target === "bengaluru" || target === "bangalore"
      ? ["bengaluru", "bangalore"]
      : target === "mumbai" || target === "bombay"
        ? ["mumbai", "bombay"]
        : [target];
    if (!aliases.some((a) => loc.includes(a))) return false;
  }

  if (year?.trim()) {
    const tz = resolveEventTimeZone(event.details);
    const eventYear = formatDayInTimeZone(event.date, tz).slice(0, 4);
    if (eventYear !== year.trim()) return false;
  }

  if (timeframe) {
    const startMs = toMs(event.date);
    const tz = resolveEventTimeZone(event.details) || DEFAULT_EVENT_TIMEZONE;
    const todayTz = formatDayInTimeZone(now, tz);
    const startTz = formatDayInTimeZone(startMs, tz);
    const endTz = formatDayInTimeZone(eventEndsAt(event.date, event.details), tz);

    switch (timeframe) {
      case "past":
        if (lifecycle !== "EXPIRED") return false;
        break;
      case "upcoming":
        if (expired) return false;
        break;
      case "today":
        if (expired || startTz > todayTz || endTz < todayTz) return false;
        break;
      case "week":
        if (expired || startMs > now + 7 * 86_400_000) return false;
        break;
      case "month":
        if (expired || startMs > now + 30 * 86_400_000) return false;
        break;
    }
  }

  return true;
}

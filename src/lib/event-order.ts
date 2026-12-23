import { eventEndsAt, isEventExpired } from "@/lib/event-flags";

export type ExploreSortBy = "date" | "newest" | "oldest" | "alphabetical";

export interface OrderableEvent {
  id: string;
  status: string;
  isClosed?: boolean;
  date: Date | string;
  createdAt: Date | string;
  title: string;
  details?: unknown;
}

const IST = "Asia/Kolkata";
const istDay = (d: Date | number | string) => new Date(d).toLocaleDateString("en-CA", { timeZone: IST });
const toMs = (d: Date | string) => (d instanceof Date ? d.getTime() : new Date(d).getTime());

/**
 * Orders Explore events so non-expired (ongoing & upcoming) events always appear first,
 * prioritized chronologically by date by default, while expired/closed/ended events sink to the bottom.
 */
export function orderEventsForExplore<T extends OrderableEvent>(
  events: readonly T[],
  sortBy: ExploreSortBy = "date",
  now: number = Date.now(),
): T[] {
  const expiredMap = new Map<string, boolean>();
  for (const e of events) {
    expiredMap.set(e.id, isEventExpired(e, e.details, now));
  }

  return [...events].sort((a, b) => {
    const aExpired = expiredMap.get(a.id) ?? false;
    const bExpired = expiredMap.get(b.id) ?? false;
    if (aExpired !== bExpired) return aExpired ? 1 : -1;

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
      case "date":
      default:
        // Active/ongoing/upcoming: soonest date first; expired: most recently concluded first
        return aExpired
          ? toMs(b.date) - toMs(a.date) || a.title.localeCompare(b.title)
          : toMs(a.date) - toMs(b.date) || a.title.localeCompare(b.title);
    }
  });
}

/** Stable partition placing non-expired items before expired items (used after search ranking). */
export function partitionExpiredLast<T extends OrderableEvent>(
  events: readonly T[],
  now: number = Date.now(),
): T[] {
  const active: T[] = [];
  const expired: T[] = [];
  for (const e of events) {
    if (isEventExpired(e, e.details, now)) expired.push(e);
    else active.push(e);
  }
  return [...active, ...expired];
}

/** Applies Explore status & timeframe filters using the same IST/expiry rules as cards. */
export function matchesExploreFilters(
  event: OrderableEvent,
  options: { status?: string; timeframe?: string; now?: number },
): boolean {
  const now = options.now ?? Date.now();
  const expired = isEventExpired(event, event.details, now);
  const { status, timeframe } = options;

  if (status === "open" && (expired || event.status !== "PUBLISHED")) return false;
  if (status === "completed" && event.status !== "COMPLETED" && (!expired || event.status === "CANCELLED")) {
    return false;
  }
  if (status === "cancelled" && event.status !== "CANCELLED") return false;

  if (timeframe) {
    const startMs = toMs(event.date);
    const todayIst = istDay(now);
    const startIst = istDay(startMs);
    const endIst = istDay(eventEndsAt(event.date, event.details));

    switch (timeframe) {
      case "past":
        if (!expired) return false;
        break;
      case "upcoming":
        if (expired) return false;
        break;
      case "today":
        if (expired || startIst > todayIst || endIst < todayIst) return false;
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

/** True when an event registers on an outside site (details.registration.hideSeats), so a seat count would be meaningless. */
export const seatsHidden = (details: unknown) =>
  !!(details as { registration?: { hideSeats?: boolean } } | null | undefined)?.registration?.hideSeats;

/** The organizer form stores "No limit" as this huge capacity. Never show it as a number. */
export const NO_LIMIT = 1_000_000;
export const isUnlimited = (capacity: number) => capacity >= NO_LIMIT;

export const DEFAULT_EVENT_TIMEZONE = "Asia/Kolkata";

export type EventLifecycleStatus = "UPCOMING" | "ONGOING" | "EXPIRED" | "CANCELLED";

type ScheduleDetails = {
  schedule?: {
    end?: string;
    timezone?: string;
  };
} | null | undefined;

export function resolveEventTimeZone(details: unknown): string {
  const tz = (details as ScheduleDetails)?.schedule?.timezone;
  if (!tz || typeof tz !== "string") return DEFAULT_EVENT_TIMEZONE;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return tz;
  } catch {
    return DEFAULT_EVENT_TIMEZONE;
  }
}

export function formatDayInTimeZone(d: Date | number | string, timeZone: string = DEFAULT_EVENT_TIMEZONE): string {
  return new Date(d).toLocaleDateString("en-CA", { timeZone });
}

function endOfDayInTimeZone(d: Date, timeZone: string): Date {
  const dayStr = formatDayInTimeZone(d, timeZone);
  const [y, m, day] = dayStr.split("-").map(Number);
  const utcEnd = Date.UTC(y, m - 1, day, 23, 59, 59, 999);
  const tzDate = new Date(d.toLocaleString("en-US", { timeZone }));
  const utcDate = new Date(d.toLocaleString("en-US", { timeZone: "UTC" }));
  const offsetMs = tzDate.getTime() - utcDate.getTime();
  const candidate = new Date(utcEnd - offsetMs);
  return candidate.getTime() >= d.getTime() ? candidate : d;
}

/**
 * When an event is over: its scheduled end (details.schedule.end) when one is set and later than the start,
 * otherwise 23:59:59.999 on the event's start calendar day in its timezone (default Asia/Kolkata).
 * Never expires an ongoing event prematurely when end time is omitted.
 */
export const eventEndsAt = (date: Date | string, details: unknown): Date => {
  const start = new Date(date);
  if (isNaN(start.getTime())) return start;
  const raw = (details as ScheduleDetails)?.schedule?.end;
  const end = raw ? new Date(raw) : null;
  if (end && !isNaN(end.getTime()) && end.getTime() > start.getTime()) {
    return end;
  }
  return endOfDayInTimeZone(start, resolveEventTimeZone(details));
};

/** True strictly after the event's end timestamp has passed. */
export const hasEnded = (date: Date | string, details: unknown, now: Date | number = Date.now()) => {
  const nowMs = now instanceof Date ? now.getTime() : now;
  return nowMs > eventEndsAt(date, details).getTime();
};

/**
 * Server-safe automatic lifecycle status:
 * - CANCELLED: explicitly cancelled by organizer/admin (never overwritten)
 * - EXPIRED: COMPLETED, ARCHIVED, isClosed, or past actual end timestamp
 * - ONGOING: started (now >= start) and not yet ended (now <= end)
 * - UPCOMING: not started yet (now < start)
 */
export function getEventLifecycleStatus(
  event: { status: string; isClosed?: boolean; date: Date | string },
  details: unknown,
  now: Date | number = Date.now(),
): EventLifecycleStatus {
  if (event.status === "CANCELLED") return "CANCELLED";
  if (event.status === "COMPLETED" || event.status === "ARCHIVED" || !!event.isClosed) return "EXPIRED";

  const nowMs = now instanceof Date ? now.getTime() : now;
  const startMs = new Date(event.date).getTime();
  const endMs = eventEndsAt(event.date, details).getTime();

  if (nowMs > endMs) return "EXPIRED";
  if (nowMs >= startMs) return "ONGOING";
  return "UPCOMING";
}

/** True when an event should appear expired / closed / cancelled to public visitors. */
export const isEventExpired = (
  event: { status: string; isClosed?: boolean; date: Date | string },
  details: unknown,
  now: Date | number = Date.now(),
) => {
  const lifecycle = getEventLifecycleStatus(event, details, now);
  return lifecycle === "EXPIRED" || lifecycle === "CANCELLED";
};

export const capText = (capacity: number) => (isUnlimited(capacity) ? "No limit" : String(capacity));

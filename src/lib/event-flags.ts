/** True when an event registers on an outside site (details.registration.hideSeats), so a seat count would be meaningless. */
export const seatsHidden = (details: unknown) => !!(details as { registration?: { hideSeats?: boolean } } | null | undefined)?.registration?.hideSeats;

/** The organizer form stores "No limit" as this huge capacity. Never show it as a number. */
export const NO_LIMIT = 1_000_000;
export const isUnlimited = (capacity: number) => capacity >= NO_LIMIT;

const IST = "Asia/Kolkata";
const istDay = (d: Date | number) => new Date(d).toLocaleDateString("en-CA", { timeZone: IST });

/**
 * When an event is over: its scheduled end (details.schedule.end) when one is set and later than the start,
 * otherwise its start time.
 */
export const eventEndsAt = (date: Date | string, details: unknown): Date => {
  const start = new Date(date);
  const raw = (details as { schedule?: { end?: string } } | null | undefined)?.schedule?.end;
  const end = raw ? new Date(raw) : null;
  return end && !isNaN(end.getTime()) && end > start ? end : start;
};

/** True on or after the event's end calendar day in IST (e.g. a 13 Dec event expires on 13 Dec and after). */
export const hasEnded = (date: Date | string, details: unknown, now: Date | number = Date.now()) =>
  istDay(now) >= istDay(eventEndsAt(date, details));

/** True when an event should appear expired / closed to public visitors. */
export const isEventExpired = (
  event: { status: string; isClosed?: boolean; date: Date | string },
  details: unknown,
  now: Date | number = Date.now(),
) => event.status === "COMPLETED" || event.status === "CANCELLED" || !!event.isClosed || hasEnded(event.date, details, now);

export const capText = (capacity: number) => (isUnlimited(capacity) ? "No limit" : String(capacity));

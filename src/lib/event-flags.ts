/** True when an event registers on an outside site (details.registration.hideSeats), so a seat count would be meaningless. */
export const seatsHidden = (details: unknown) => !!(details as { registration?: { hideSeats?: boolean } } | null | undefined)?.registration?.hideSeats;

/** The organizer form stores "No limit" as this huge capacity. Never show it as a number. */
export const NO_LIMIT = 1_000_000;
export const isUnlimited = (capacity: number) => capacity >= NO_LIMIT;
/** Capacity as text for "12 / {capacity}" style labels. */
/**
 * When an event is over: its scheduled end (details.schedule.end) when one is set and later than the start,
 * otherwise its start time. Registration and "upcoming" listings stay open until then.
 */
export const eventEndsAt = (date: Date | string, details: unknown): Date => {
  const start = new Date(date);
  const raw = (details as { schedule?: { end?: string } } | null | undefined)?.schedule?.end;
  const end = raw ? new Date(raw) : null;
  return end && !isNaN(end.getTime()) && end > start ? end : start;
};
export const hasEnded = (date: Date | string, details: unknown) => eventEndsAt(date, details).getTime() < Date.now();

export const capText = (capacity: number) => (isUnlimited(capacity) ? "No limit" : String(capacity));

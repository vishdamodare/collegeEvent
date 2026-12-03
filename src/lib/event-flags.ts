/** True when an event registers on an outside site (details.registration.hideSeats), so a seat count would be meaningless. */
export const seatsHidden = (details: unknown) => !!(details as { registration?: { hideSeats?: boolean } } | null | undefined)?.registration?.hideSeats;

/** The organizer form stores "No limit" as this huge capacity. Never show it as a number. */
export const NO_LIMIT = 1_000_000;
export const isUnlimited = (capacity: number) => capacity >= NO_LIMIT;
/** Capacity as text for "12 / {capacity}" style labels. */
export const capText = (capacity: number) => (isUnlimited(capacity) ? "No limit" : String(capacity));

/** True when an event registers on an outside site (details.registration.hideSeats), so a seat count would be meaningless. */
export const seatsHidden = (details: unknown) => !!(details as { registration?: { hideSeats?: boolean } } | null | undefined)?.registration?.hideSeats;

export interface TimelineNode {
  title: string;
  subtitle: string;
  desc: string;
}

export interface Event {
  id: string;
  title: string;
  cat: string;
  categorySlug?: string;
  college: string;
  venue: string;
  date: string;
  participants: string;
  prize: string;
  img: string;
  sub: string;
  badge: string;
  slug?: string;
  /** ISO date, for sorting and grouping (date above is the display string) */
  dateISO?: string;
  timeline?: TimelineNode[];
  /** Enriched discovery fields for the app-style front page */
  priceLabel?: string;
  isFree?: boolean;
  isThisWeek?: boolean;
  eventType?: "INDIVIDUAL" | "TEAM" | string;
  teamMinSize?: number;
  teamMaxSize?: number;
  seatsLeft?: number | null;
  hideSeats?: boolean;
  registrationCount?: number;
  verified?: boolean;
  organizerName?: string;
  isSaved?: boolean;
  isRegistered?: boolean;
}

export interface StudentPassPreview {
  ticketId: string;
  ticketNumber: string;
  status: string;
  qr: string;
  eventTitle: string;
  eventSlug: string;
  eventDate: string;
  venue: string;
  college: string;
  img: string;
}

export interface Category {
  name: string;
  count: string;
  icon: string;
  glow: string;
}

export interface PastEvent {
  name: string;
  icon: string;
  type: string;
}

export interface CollegeInfo {
  loc: string;
  founded: string;
  students: string;
  events: string;
  img: string;
  about: string;
  gallery: string[];
  past: PastEvent[];
}

export interface College {
  name: string;
  loc: string;
  events: string;
  students: string;
  img: string;
}

export interface Testimonial {
  quote: string;
  name: string;
  role: string;
  avatar: string;
}

export interface OfficialEmail {
  key: "support" | "partnerships" | "events" | "tickets" | "contact";
  label: string;
  email: string;
  topic: string;
}

export const OFFICIAL_EMAILS: readonly OfficialEmail[] = [
  {
    key: "support",
    label: "General Support",
    email: "support@collegeevent.in",
    topic: "General Support",
  },
  {
    key: "partnerships",
    label: "Partnerships",
    email: "partnerships@collegeevent.in",
    topic: "Sponsorship & partnership",
  },
  {
    key: "events",
    label: "Events",
    email: "events@collegeevent.in",
    topic: "List our college fest",
  },
  {
    key: "tickets",
    label: "Tickets",
    email: "tickets@collegeevent.in",
    topic: "Ticket or check-in help",
  },
  {
    key: "contact",
    label: "General Enquiries",
    email: "contact@collegeevent.in",
    topic: "General enquiry",
  },
] as const;

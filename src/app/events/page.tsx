import type { Metadata } from "next";
import { getPublishedEvents, getCategories } from "@/actions/events";
import { EventsClient } from "./EventsClient";

export const metadata: Metadata = {
  title: "Upcoming College Events — Fests, Hackathons & Competitions | CollegeEvent",
  description:
    "Browse upcoming college events in India: hackathons, technical fests, dance, music and cultural competitions. Filter by category and register free.",
  keywords: [
    "upcoming college events",
    "events mumbai student",
    "Mumbai student events",
    "student events in Mumbai",
    "college fests Mumbai",
    "hackathons in India",
  ],
  // Filtered/sorted/paged views (?q=, ?category=, ?page=) all canonicalise to the main listing
  alternates: { canonical: "/events" },
};

interface EventsPageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    sort?: string;
    page?: string;
    perPage?: string;
    status?: string;
    time?: string;
  }>;
}

export default async function EventsPage({ searchParams }: EventsPageProps) {
  const params = await searchParams;
  const page = Math.max(1, Number.parseInt(params.page ?? "", 10) || 1);
  const perPage = Math.min(100, Math.max(10, Number.parseInt(params.perPage ?? "", 10) || 10));
  const sort = params.sort ?? "date";
  const search = params.q ?? "";
  const categorySlug = params.category ?? "";
  const statusFilter = params.status ?? "";
  const timeframe = params.time ?? "";

  const [{ events, total }, categories] = await Promise.all([
    getPublishedEvents({
      take: perPage,
      skip: (page - 1) * perPage,
      search: search || undefined,
      categorySlug: categorySlug || undefined,
      sortBy: sort as "date" | "newest" | "oldest" | "alphabetical",
      statusFilter: statusFilter || undefined,
      timeframe: timeframe || undefined,
    }),
    getCategories(),
  ]);

  const totalPages = Math.ceil(total / perPage);

  return (
    <EventsClient
      events={events}
      categories={categories}
      totalPages={totalPages}
      totalItems={total}
      currentPage={page}
      perPage={perPage}
      currentSort={sort}
      currentSearch={search}
      currentCategory={categorySlug}
      currentStatus={statusFilter}
      currentTimeframe={timeframe}
    />
  );
}

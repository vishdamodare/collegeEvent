import type { Metadata } from "next";
import { getCategories, getPastEvents } from "@/actions/events";
import { PastEventsClient } from "./PastEventsClient";

export const metadata: Metadata = {
  title: "Past Events & Event Archive — CollegeEvent",
  description:
    "Explore past college events, workshops, hackathons, conferences, and competitions archived on CollegeEvent for reference.",
  alternates: { canonical: "/events/past" },
};

interface PastEventsPageProps {
  searchParams: Promise<{
    q?: string;
    type?: string;
    category?: string;
    city?: string;
    year?: string;
    page?: string;
    perPage?: string;
  }>;
}

export default async function PastEventsPage({ searchParams }: PastEventsPageProps) {
  const params = await searchParams;
  const page = Math.max(1, Number.parseInt(params.page ?? "", 10) || 1);
  const perPage = Math.min(100, Math.max(10, Number.parseInt(params.perPage ?? "", 10) || 12));
  const type = params.type ?? "all";
  const search = params.q ?? "";
  const categorySlug = params.category ?? "";
  const city = params.city ?? "";
  const year = params.year ?? "";

  const [{ events, total, years, cities }, categories] = await Promise.all([
    getPastEvents({
      take: perPage,
      skip: (page - 1) * perPage,
      type,
      categorySlug: categorySlug || undefined,
      city: city || undefined,
      year: year || undefined,
      search: search || undefined,
    }),
    getCategories(),
  ]);

  const totalPages = Math.ceil(total / perPage);

  return (
    <PastEventsClient
      events={events}
      categories={categories}
      years={years}
      cities={cities}
      totalPages={totalPages}
      totalItems={total}
      currentPage={page}
      perPage={perPage}
      currentType={type}
      currentSearch={search}
      currentCategory={categorySlug}
      currentCity={city}
      currentYear={year}
    />
  );
}

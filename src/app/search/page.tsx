import type { Metadata } from "next";
import { runPlatformSearch } from "@/lib/search-index";
import { SearchResultsClient } from "./SearchResultsClient";

export const metadata: Metadata = {
  title: "Search Events & Colleges | CollegeEvent",
  description:
    "Discover college fests, hackathons, workshops, competitions and partner campuses across India.",
  alternates: { canonical: "/search" },
};

interface SearchPageProps {
  searchParams: Promise<{
    q?: string;
    tab?: string;
    epage?: string;
    cpage?: string;
  }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const query = (params.q ?? "").trim().slice(0, 120);
  const tab =
    params.tab === "events" || params.tab === "colleges" ? params.tab : "all";
  const eventPage = Math.max(1, Number.parseInt(params.epage ?? "", 10) || 1);
  const collegePage = Math.max(1, Number.parseInt(params.cpage ?? "", 10) || 1);

  const results = await runPlatformSearch(query, {
    eventLimit: 12,
    collegeLimit: 12,
    eventPage,
    collegePage,
  });

  return (
    <SearchResultsClient
      initialQuery={query}
      initialTab={tab}
      eventPage={eventPage}
      collegePage={collegePage}
      results={results}
    />
  );
}

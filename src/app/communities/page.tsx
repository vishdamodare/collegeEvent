import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { getRequestSession } from "@/lib/session-cache";
import { getDiscoveryHighlights, listCommunities } from "@/actions/communities";
import { CommunitiesDiscoveryClient } from "@/components/communities/CommunitiesDiscoveryClient";
import { absoluteUrl } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Discover College Communities & Student Clubs | CollegeEvent",
  description:
    "Explore student councils, coding clubs, cultural societies, and campus communities across India on CollegeEvent.",
  alternates: { canonical: absoluteUrl("/communities") },
  openGraph: {
    title: "Discover College Communities & Student Clubs | CollegeEvent",
    description:
      "Find your people. Build your campus. Join college clubs, student councils, and communities.",
    url: absoluteUrl("/communities"),
    type: "website",
  },
};

export default async function CommunitiesPage() {
  const [session, initialList, highlights] = await Promise.all([
    getRequestSession(),
    listCommunities({ page: 1, limit: 12, sort: "popular" }),
    getDiscoveryHighlights(),
  ]);

  return (
    <main className="min-h-screen bg-[var(--color-background)] text-[var(--color-text-main)]">
      <Navbar />
      <CommunitiesDiscoveryClient
        initialItems={initialList.items}
        initialTotal={initialList.total}
        initialHasMore={initialList.hasMore}
        highlights={highlights}
        isAuthenticated={!!session?.user}
      />
      <Footer />
    </main>
  );
}

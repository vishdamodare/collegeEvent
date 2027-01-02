import type { Metadata } from "next";
import { headers } from "next/headers";
import { unstable_cache } from "next/cache";
import { getSessionCookie } from "better-auth/cookies";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { getRequestSession } from "@/lib/session-cache";
import {
  getDiscoveryHighlights,
  listCommunities,
  type CommunityCardData,
} from "@/actions/communities";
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

const cacheKey = process.env.VERCEL_GIT_COMMIT_SHA ?? "dev";

function hydrateCommunityDates<T extends { createdAt: Date | string; lastActivityAt: Date | string }>(
  c: T
): T {
  return {
    ...c,
    createdAt: new Date(c.createdAt),
    lastActivityAt: new Date(c.lastActivityAt),
  };
}

const getCachedPublicCommunities = unstable_cache(
  async () => {
    const [initialList, highlights] = await Promise.all([
      listCommunities({ page: 1, limit: 12, sort: "popular", skipSession: true }),
      getDiscoveryHighlights({ skipSession: true }),
    ]);
    return { initialList, highlights };
  },
  ["communities-public-discovery", cacheKey],
  { revalidate: 60, tags: ["communities"] },
);

export default async function CommunitiesPage() {
  const hasSessionCookie = !!getSessionCookie(await headers());

  if (!hasSessionCookie) {
    const { initialList, highlights } = await getCachedPublicCommunities();
    return (
      <main className="min-h-screen bg-[var(--color-background)] text-[var(--color-text-main)]">
        <Navbar />
        <CommunitiesDiscoveryClient
          initialItems={initialList.items.map(hydrateCommunityDates)}
          initialTotal={initialList.total}
          initialHasMore={initialList.hasMore}
          highlights={{
            ...highlights,
            trending: highlights.trending.map(hydrateCommunityDates),
            popular: highlights.popular.map(hydrateCommunityDates),
            newlyCreated: highlights.newlyCreated.map(hydrateCommunityDates),
            yourCollege: highlights.yourCollege.map(hydrateCommunityDates),
            recommended: highlights.recommended.map(hydrateCommunityDates),
          }}
          isAuthenticated={false}
        />
        <Footer />
      </main>
    );
  }

  const [session, initialList, highlights] = await Promise.all([
    getRequestSession(),
    listCommunities({ page: 1, limit: 12, sort: "popular" }),
    getDiscoveryHighlights(),
  ]);

  return (
    <main className="min-h-screen bg-[var(--color-background)] text-[var(--color-text-main)]">
      <Navbar />
      <CommunitiesDiscoveryClient
        initialItems={initialList.items as CommunityCardData[]}
        initialTotal={initialList.total}
        initialHasMore={initialList.hasMore}
        highlights={highlights}
        isAuthenticated={!!session?.user}
      />
      <Footer />
    </main>
  );
}

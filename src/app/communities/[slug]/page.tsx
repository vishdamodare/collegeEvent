import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { getRequestSession } from "@/lib/session-cache";
import { getCommunityProfile } from "@/actions/communities";
import { listCommunityPosts } from "@/actions/community-engagement";
import { CommunityProfileClient } from "@/components/communities/CommunityProfileClient";
import { absoluteUrl, breadcrumbLd, clip } from "@/lib/seo";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ invite?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getCommunityProfile(slug);
  if (!profile) {
    return { title: "Community Not Found | CollegeEvent" };
  }

  const { community } = profile;
  const isPrivate = community.visibility === "PRIVATE";
  const url = absoluteUrl(`/communities/${community.slug}`);
  const title = `${community.name}${community.collegeName ? ` – ${community.collegeName}` : ""} | CollegeEvent Communities`;
  const description = isPrivate
    ? "Private campus community on CollegeEvent."
    : clip(community.description, 155);

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: isPrivate ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: isPrivate
      ? undefined
      : {
          title,
          description,
          url,
          type: "website",
          images: community.coverUrl
            ? [{ url: community.coverUrl, alt: community.name }]
            : community.logoUrl
              ? [{ url: community.logoUrl, alt: community.name }]
              : undefined,
        },
  };
}

export default async function CommunityDetailPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { invite } = await searchParams;
  const [session, profile] = await Promise.all([
    getRequestSession(),
    getCommunityProfile(slug, invite ?? null),
  ]);

  if (!profile) notFound();

  const postsResult = profile.isPrivateLocked
    ? { posts: [], locked: true }
    : await listCommunityPosts(profile.community.id);

  const isPublic = profile.community.visibility !== "PRIVATE";
  const jsonLd = isPublic
    ? {
        "@context": "https://schema.org",
        "@type": "Organization",
        name: profile.community.name,
        description: clip(profile.community.description, 250),
        url: absoluteUrl(`/communities/${profile.community.slug}`),
        ...(profile.community.logoUrl ? { logo: profile.community.logoUrl } : {}),
      }
    : null;

  const crumbs = isPublic
    ? breadcrumbLd([
        ["Home", "/"],
        ["Communities", "/communities"],
        [profile.community.name, `/communities/${profile.community.slug}`],
      ])
    : null;

  return (
    <main className="min-h-screen bg-[var(--color-background)] text-[var(--color-text-main)]">
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      {crumbs && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs) }}
        />
      )}
      <Navbar />
      <CommunityProfileClient
        data={profile}
        initialPosts={postsResult.posts}
        currentUserId={session?.user?.id ?? null}
      />
      <Footer />
    </main>
  );
}

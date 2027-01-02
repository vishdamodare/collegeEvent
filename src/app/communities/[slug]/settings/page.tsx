import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { getCommunitySettingsData } from "@/actions/community-admin";
import { CommunitySettingsClient } from "@/components/communities/CommunitySettingsClient";

export const metadata: Metadata = {
  title: "Community Settings | CollegeEvent",
  robots: { index: false, follow: false },
};

export default async function CommunitySettingsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getCommunitySettingsData(slug);

  if ("error" in data) {
    if (data.error === "UNAUTHENTICATED") {
      redirect(`/login?callbackUrl=${encodeURIComponent(`/communities/${slug}/settings`)}`);
    }
    if (data.error === "NOT_FOUND") notFound();
    redirect(`/communities/${slug}`);
  }

  return (
    <main className="min-h-screen bg-[var(--color-background)] text-[var(--color-text-main)]">
      <Navbar />
      <CommunitySettingsClient data={data} />
      <Footer />
    </main>
  );
}

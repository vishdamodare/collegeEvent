import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { getMyCommunitiesDashboard } from "@/actions/communities";
import { MyCommunitiesClient } from "@/components/communities/MyCommunitiesClient";

export const metadata: Metadata = {
  title: "My Communities | CollegeEvent",
  robots: { index: false, follow: false },
};

export default async function MyCommunitiesPage() {
  const data = await getMyCommunitiesDashboard();
  if (!data) {
    redirect("/login?callbackUrl=%2Fmy-communities");
  }

  return (
    <main className="min-h-screen bg-[var(--color-background)] text-[var(--color-text-main)]">
      <Navbar />
      <MyCommunitiesClient data={data} />
      <Footer />
    </main>
  );
}

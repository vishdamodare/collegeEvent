import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  Building2,
  CalendarPlus,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { getAdminUser } from "@/lib/admin-auth";
import { allCampuses } from "@/lib/colleges";
import { CreateCommunityForm } from "@/components/communities/CreateCommunityForm";

export const metadata: Metadata = {
  title: "Create a Community | CollegeEvent",
  description: "Start a college club, student council, society, or interest group on CollegeEvent.",
  robots: { index: false, follow: false },
};

export default async function CreateCommunityPage() {
  const { session, user, access } = await getAdminUser();

  if (!session?.user || !access) {
    const isPendingOrganizer = user?.role === "ORGANIZER" && !access;
    const isStudent = !!session?.user && user?.role === "STUDENT";

    return (
      <main className="min-h-screen bg-[var(--color-background)] text-[var(--color-text-main)]">
        <Navbar />
        <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-32 sm:pt-36 pb-24">
          <Link
            href="/communities"
            className="inline-flex items-center gap-2 text-[13.5px] font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] mb-6"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Communities
          </Link>

          <div className="rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)] p-6 sm:p-10 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 text-[#A78BFA] text-[12px] font-semibold">
              <ShieldCheck className="w-4 h-4" /> Organizer Account Required
            </div>

            <div>
              <h1 className="text-[28px] sm:text-[36px] font-extrabold font-[family-name:var(--font-anton)] leading-tight">
                Log in as an Organizer to Create a Community
              </h1>
              <p className="mt-2.5 text-[14.5px] sm:text-[15.5px] text-[var(--color-text-muted)] leading-relaxed">
                {isPendingOrganizer
                  ? "Your Organizer account is currently pending approval. Once approved, you can launch communities and host events from one unified dashboard."
                  : isStudent
                    ? "You are currently signed in with a Student account. Creating a community requires an Organizer account so your club or council gets full event & analytics controls."
                    : "Creating a community requires an Organizer account so your club, council, or society gets access to the complete Organizer Console alongside your community."}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
              {[
                {
                  icon: CalendarPlus,
                  title: "Create & Link Events",
                  desc: "Publish college events and link them directly to your community.",
                },
                {
                  icon: BarChart3,
                  title: "Overall Analytics Dashboard",
                  desc: "Track registrations, attendance, check-ins, and community growth.",
                },
                {
                  icon: Ticket,
                  title: "Official Ticketing & QR",
                  desc: "Issue verified student tickets and manage check-ins seamlessly.",
                },
                {
                  icon: Users,
                  title: "Member & Role Control",
                  desc: "Approve join requests, assign moderators, and manage announcements.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="p-4 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] flex items-start gap-3"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#8B5CF6]/15 text-[#A78BFA] flex items-center justify-center shrink-0">
                    <item.icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[13.5px] font-bold text-[var(--color-text-main)]">
                      {item.title}
                    </div>
                    <p className="text-[12.5px] text-[var(--color-text-muted)] mt-0.5 leading-snug">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 flex flex-col sm:flex-row flex-wrap gap-3">
              {isPendingOrganizer ? (
                <Link
                  href="/pending-approval"
                  className="h-11 px-6 rounded-full bg-[var(--color-lime)] text-[#0B0B08] text-[14px] font-bold inline-flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4" /> Check Approval Status
                </Link>
              ) : (
                <>
                  {!session?.user && (
                    <Link
                      href="/login?callbackUrl=%2Fcommunities%2Fcreate"
                      className="h-11 px-6 rounded-full bg-[var(--color-lime)] text-[#0B0B08] text-[14px] font-bold inline-flex items-center justify-center gap-2"
                    >
                      Log in as Organizer
                    </Link>
                  )}
                  <Link
                    href="/organizer"
                    className={
                      !session?.user
                        ? "h-11 px-6 rounded-full bg-[#8B5CF6] text-white text-[14px] font-bold inline-flex items-center justify-center gap-2"
                        : "h-11 px-6 rounded-full bg-[var(--color-lime)] text-[#0B0B08] text-[14px] font-bold inline-flex items-center justify-center gap-2"
                    }
                  >
                    <Building2 className="w-4 h-4" /> Register as Organizer
                  </Link>
                </>
              )}

              <Link
                href="/communities"
                className="h-11 px-6 rounded-full bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[var(--color-text-main)] text-[14px] font-semibold inline-flex items-center justify-center"
              >
                Explore Communities
              </Link>
            </div>
          </div>
        </div>
        <Footer />
      </main>
    );
  }

  const campuses = await allCampuses();

  return (
    <main className="min-h-screen bg-[var(--color-background)] text-[var(--color-text-main)]">
      <Navbar />
      <CreateCommunityForm
        campuses={campuses.map((c) => ({
          slug: c.slug,
          name: c.name,
          city: c.city,
          state: c.state,
        }))}
      />
      <Footer />
    </main>
  );
}

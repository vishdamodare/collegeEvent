import type { Metadata } from "next";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TechithonSite } from "@/components/techithon/TechithonSite";

const SLUG = "techithon-27";

export const metadata: Metadata = {
  title: "TECHITHON'27 — Website Building Competition | Atharva University",
  description:
    "TECHITHON'27 by Atharva University, Mumbai: build the digital face of the fest and win ₹5,000. Technical events, games and free registration. Open to all students. Friday 4 December.",
  alternates: { canonical: "/techithon-27" },
  openGraph: {
    title: "TECHITHON'27 — Website Building Competition",
    description: "Think. Create. Innovate. The best website developer wins ₹5,000. Open to all students.",
    url: "/techithon-27",
    images: [{ url: "/campuses/techithon-27-hero.png", alt: "TECHITHON'27 — Website Building Competition" }],
  },
};

export const dynamic = "force-dynamic"; // shows this visitor's own registration state

export default async function Techithon27Page({ searchParams }: { searchParams: Promise<{ register?: string }> }) {
  const [{ register }, session] = await Promise.all([
    searchParams,
    auth.api.getSession({ headers: await headers() }).catch(() => null),
  ]);

  const event = await prisma.event.findUnique({
    where: { slug: SLUG },
    select: { id: true, title: true, date: true, location: true, capacity: true, eventType: true, teamMinSize: true, teamMaxSize: true, additionalQuestions: true, status: true },
  });

  // Same lookup the event page does: the student's profile (to pre-fill the wizard) and any ticket they already hold
  const user = session?.user;
  let profile = null;
  let ticketId: string | null = null;
  if (event && user && (user as { role?: string }).role === "STUDENT") {
    profile = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
      include: {
        user: { select: { name: true, email: true } },
        registrations: { where: { eventId: event.id, status: { not: "CANCELLED" } }, include: { ticket: { select: { id: true } } }, take: 1 },
      },
    });
    ticketId = profile?.registrations[0]?.ticket?.id ?? null;
  }
  const registered = !!profile?.registrations[0];

  return (
    <TechithonSite
      event={event && event.status === "PUBLISHED" ? { ...event, date: event.date.toISOString() } : null}
      signedIn={!!user}
      isStudent={(user as { role?: string } | undefined)?.role === "STUDENT"}
      profile={profile ? (({ registrations, ...rest }) => (void registrations, rest))(profile) : null}
      registered={registered}
      ticketId={ticketId}
      autoOpen={register === "true"}
    />
  );
}

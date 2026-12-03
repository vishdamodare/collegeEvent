import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TechithonSite } from "@/components/techithon/TechithonSite";

const SLUG = "techithon-27";

export const metadata: Metadata = {
  title: "TECHITHON'27 — Website Building Competition | Atharva University",
  description:
    "TECHITHON'27 by Atharva University, Mumbai: build the digital face of the fest. Technical events, games and free registration. Open to all students. Friday 4 December.",
  alternates: { canonical: "/techithon-27" },
  openGraph: {
    title: "TECHITHON'27 — Website Building Competition",
    description: "Think. Create. Innovate. Open to all students.",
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
  // old sign-in links came back here with ?register=true: send them to the registration page
  if (register === "true") redirect("/techithon-27/register");

  const event = await prisma.event.findUnique({
    where: { slug: SLUG },
    select: { id: true, title: true, date: true, location: true, capacity: true, eventType: true, teamMinSize: true, teamMaxSize: true, additionalQuestions: true, status: true },
  });

  // Any ticket this student already holds, so the buttons read "View my ticket"
  const user = session?.user;
  let ticketId: string | null = null;
  let registered = false;
  if (event && user && (user as { role?: string }).role === "STUDENT") {
    const reg = await prisma.registration.findFirst({
      where: { eventId: event.id, status: { not: "CANCELLED" }, student: { userId: user.id } },
      select: { ticket: { select: { id: true } } },
    });
    registered = !!reg;
    ticketId = reg?.ticket?.id ?? null;
  }

  return (
    <TechithonSite
      event={event && event.status === "PUBLISHED" ? { ...event, date: event.date.toISOString() } : null}
      registered={registered}
      ticketId={ticketId}
    />
  );
}

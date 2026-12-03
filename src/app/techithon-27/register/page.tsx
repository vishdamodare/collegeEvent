import type { Metadata } from "next";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { RegisterPage } from "@/components/techithon/RegisterPage";

export const metadata: Metadata = {
  title: "Register for TECHITHON'27 | Atharva University",
  description: "Register free for TECHITHON'27, the website building competition at Atharva University, Mumbai.",
  alternates: { canonical: "/techithon-27/register" },
};

export const dynamic = "force-dynamic"; // shows this visitor's own state

export default async function TechithonRegister() {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  const event = await prisma.event.findUnique({ where: { slug: "techithon-27" }, select: { id: true, status: true } });
  const user = session?.user as { id: string; name: string; email: string; role?: string } | undefined;

  let profile = null;
  let ticketId: string | null = null;
  if (event && user?.role === "STUDENT") {
    const p = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
      select: {
        phoneNumber: true, college: true, branch: true, academicYear: true, bio: true, gender: true, studentId: true, interests: true, profileImage: true,
        registrations: { where: { eventId: event.id, status: { not: "CANCELLED" } }, select: { ticket: { select: { id: true } } }, take: 1 },
      },
    });
    if (p) {
      const { registrations, ...rest } = p;
      profile = rest;
      ticketId = registrations[0]?.ticket?.id ?? (registrations.length ? "" : null);
    }
  }

  return (
    <RegisterPage
      eventId={event?.status === "PUBLISHED" ? event.id : null}
      user={user ? { name: user.name, email: user.email, isStudent: user.role === "STUDENT" } : null}
      profile={profile}
      ticketId={ticketId}
    />
  );
}

import { prisma } from "@/lib/prisma";
import { requireAccess } from "@/lib/admin-auth";
import { CheckInClient } from "./CheckInClient";

export const dynamic = "force-dynamic";

export default async function CheckInPage({
  searchParams,
}: {
  searchParams: Promise<{ eventId?: string }>;
}) {
  // Check-in needs the "attendance" permission (owner / admin); everyone else is sent back to the console home
  const [{ user, access }, params] = await Promise.all([
    requireAccess("attendance"),
    searchParams,
  ]);

  const orgWhere = user.role === "SUPER_ADMIN" ? undefined : { organizerId: access.ownerId };

  const [eventsRaw, activeTickets] = await Promise.all([
    prisma.event.findMany({
      where: {
        ...orgWhere,
        status: { in: ["PUBLISHED", "COMPLETED"] },
      },
      select: {
        id: true,
        title: true,
        date: true,
        registrations: {
          where: { status: { not: "CANCELLED" } },
          select: { checkedIn: true },
        },
      },
      orderBy: { date: "asc" },
    }),
    prisma.ticket.findMany({
      where: {
        status: "ACTIVE",
        event: orgWhere,
      },
      include: {
        event: { select: { id: true, title: true } },
        student: {
          include: {
            user: { select: { name: true, email: true } },
          },
        },
        registration: { select: { id: true, teamName: true } },
      },
      take: 16,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const events = eventsRaw.map((e) => ({
    id: e.id,
    title: e.title,
    dateISO: e.date.toISOString(),
    totalRegistered: e.registrations.length,
    checkedIn: e.registrations.filter((r) => r.checkedIn).length,
  }));

  const demoTickets = activeTickets.map((t) => ({
    ticketNumber: t.ticketNumber,
    token: t.verificationToken,
    studentName: t.student.user.name,
    eventId: t.event.id,
    eventName: t.event.title,
    teamName: t.registration.teamName || "Individual",
  }));

  const initialEventId = events.some((e) => e.id === params.eventId) ? params.eventId! : "";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-anton text-[28px] font-bold tracking-tight leading-tight text-text-main">
          Check people in
        </h1>
        <p className="text-[14px] text-text-faint mt-1">
          Select an event for event-wise check-in, then scan a student&apos;s QR code or enter their ticket number.
        </p>
      </div>

      <CheckInClient events={events} initialEventId={initialEventId} demoTickets={demoTickets} />
    </div>
  );
}

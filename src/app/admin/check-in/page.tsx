import { prisma } from "@/lib/prisma";
import { requireAccess } from "@/lib/admin-auth";
import { CheckInClient } from "./CheckInClient";

export const dynamic = "force-dynamic";

export default async function CheckInPage() {
  // Check-in needs the "attendance" permission (owner / admin); everyone else is sent back to the console home
  const { user, access } = await requireAccess("attendance");

  // Load a list of active tickets for testing scans in the dashboard
  const activeTickets = await prisma.ticket.findMany({
    where: {
      status: "ACTIVE",
      // Only a super admin sees every event; everyone else, team members included, sees just their organization's
      event: user.role === "SUPER_ADMIN" ? undefined : { organizerId: access.ownerId },
    },
    include: {
      event: { select: { title: true } },
      student: {
        include: {
          user: { select: { name: true, email: true } },
        },
      },
      registration: { select: { id: true, teamName: true } },
    },
    take: 8,
    orderBy: { createdAt: "desc" },
  });

  // Map into simple structures for the client component
  const demoTickets = activeTickets.map(t => ({
    ticketNumber: t.ticketNumber,
    token: t.verificationToken,
    studentName: t.student.user.name,
    eventName: t.event.title,
    teamName: t.registration.teamName || "Individual",
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-anton text-[28px] font-bold tracking-tight leading-tight text-text-main">Check people in</h1>
        <p className="text-[14px] text-text-faint mt-1">Point the camera at a student&apos;s ticket QR, or type their ticket code.</p>
      </div>

      <CheckInClient demoTickets={demoTickets} />
    </div>
  );
}

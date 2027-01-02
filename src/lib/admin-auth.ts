import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { can, type Perm, type TeamLevel } from "@/lib/teamAccess";

/** Whose console the signed-in person is acting in, and with what level. */
export interface AdminAccess {
  /** The organizer whose events and data every query must be scoped to (the person's own id unless they are on someone's team). */
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  ownerProfile: NonNullable<Awaited<ReturnType<typeof loadUser>>>["organizerProfile"];
  level: TeamLevel;
  isTeam: boolean;
}

async function loadUser(id: string) {
  return prisma.user.findUnique({ where: { id }, include: { organizerProfile: true } });
}

// One session + DB lookup per request, shared by admin/layout.tsx and every admin action it renders.
// Role, approval and team membership come from the DB (not the 5-min session cookie cache) so a revoked admin or removed team member loses access immediately.
export const getAdminUser = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return { session: null, user: null, access: null as AdminAccess | null };
  const user = await loadUser(session.user.id);
  if (!user) return { session, user: null, access: null as AdminAccess | null };

  let access: AdminAccess | null = null;
  const own = { ownerId: user.id, ownerName: user.name, ownerEmail: user.email, ownerProfile: user.organizerProfile, level: "OWNER" as const, isTeam: false };

  if (user.role === "SUPER_ADMIN") {
    access = own;
  } else {
    // If they joined an existing college (or were invited) and are an ACTIVE team member of an approved organizer,
    // route them to that college's admin dashboard with their assigned permission level.
    const teamMembership = user.emailVerified
      ? await prisma.organizerTeamMember.findFirst({
          where: {
            email: { equals: user.email, mode: "insensitive" },
            status: "ACTIVE",
            organizer: { organizerProfile: { is: { verificationStatus: "APPROVED" } } },
          },
          orderBy: { createdAt: "asc" },
          include: { organizer: { include: { organizerProfile: true } } },
        })
      : null;

    if (user.role === "ORGANIZER" && user.organizerProfile?.verificationStatus === "APPROVED") {
      if (user.organizerProfile.approvalTarget === "COLLEGE_ADMIN" && teamMembership) {
        const level: TeamLevel =
          teamMembership.role === "ADMIN" ? "ADMIN" : teamMembership.role === "EDITOR" ? "EDITOR" : "VIEWER";
        access = {
          ownerId: teamMembership.organizerId,
          ownerName: teamMembership.organizer.name,
          ownerEmail: teamMembership.organizer.email,
          ownerProfile: teamMembership.organizer.organizerProfile,
          level,
          isTeam: true,
        };
      } else if (user.organizerProfile.approvalTarget !== "COLLEGE_ADMIN") {
        access = own;
      }
    } else if (teamMembership) {
      const level: TeamLevel =
        teamMembership.role === "ADMIN" ? "ADMIN" : teamMembership.role === "EDITOR" ? "EDITOR" : "VIEWER";
      access = {
        ownerId: teamMembership.organizerId,
        ownerName: teamMembership.organizer.name,
        ownerEmail: teamMembership.organizer.email,
        ownerProfile: teamMembership.organizer.organizerProfile,
        level,
        isTeam: true,
      };
    }
  }
  return { session, user, access };
});

/**
 * For server-component pages under /admin: sends signed-out people to login and anyone without the permission away.
 * Returns the access context on success.
 */
export async function requireAccess(perm?: Perm) {
  const { session, user, access } = await getAdminUser();
  if (!session?.user) redirect("/login?callbackUrl=/admin");
  if (!user || !access) redirect(user?.role === "ORGANIZER" ? "/pending-approval" : "/unauthorized");
  if (perm && !can(access.level, perm)) redirect("/admin");
  return { user, access };
}

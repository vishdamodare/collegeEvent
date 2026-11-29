import { redirect } from "next/navigation";
import { getAdminUser } from "@/lib/admin-auth";
import { ROLE_LABEL } from "@/lib/teamAccess";
import { AdminShell } from "@/components/admin/AdminShell";
import { campusFor } from "@/lib/campuses";

export const metadata = {
  title: "Admin Dashboard — CollegeEvent",
  // Private organizer console: never index (access itself is enforced by auth, not by this)
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Cached per request: the page's admin actions reuse this lookup instead of repeating it
  const { session, user, access } = await getAdminUser();

  if (!session?.user) {
    redirect("/login?callbackUrl=/admin");
  }

  // Access = an approved organizer, a super admin, or an accepted team member of an approved organizer (see lib/admin-auth.ts)
  if (!user || !access) {
    redirect(user?.role === "ORGANIZER" ? "/pending-approval" : "/unauthorized");
  }

  // Everything below describes the organization the person is acting for (the owner's, for a team member)
  const op = access.ownerProfile;

  const profile = {
    name: user.name || "Organizer",
    email: user.email || "",
    college: op?.college || "Your College",
    department: op?.department || "General",
    position: access.isTeam ? ROLE_LABEL[access.level] : op?.position || (user.role === "SUPER_ADMIN" ? "Super Admin" : "Coordinator"),
    // Logo shown in the sidebar: the one set on the public page, else the campus default
    logo: op?.pageLogo || campusFor(op?.college)?.logo || null,
  };

  return (
    <>
      <AdminShell profile={profile} level={access.level}>{children}</AdminShell>
    </>
  );
}

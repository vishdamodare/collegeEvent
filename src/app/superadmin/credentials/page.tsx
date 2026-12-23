import { requireSuperAdmin } from "@/lib/superadmin";
import { getOrganizerCredentialsAndAnalytics } from "@/lib/organizer-credentials";
import { CredentialsClient } from "@/components/superadmin/CredentialsClient";

export const dynamic = "force-dynamic";

export default async function SuperAdminCredentialsPage() {
  await requireSuperAdmin();
  const data = await getOrganizerCredentialsAndAnalytics();
  return <CredentialsClient initialData={data} />;
}

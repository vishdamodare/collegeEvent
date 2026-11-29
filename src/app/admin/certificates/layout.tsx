import { requireAccess } from "@/lib/admin-auth";

// The page itself is a client component, so the permission check lives here (owner / admin only)
export default async function CertificatesLayout({ children }: { children: React.ReactNode }) {
  await requireAccess("certificates");
  return children;
}

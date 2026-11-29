import { QuickEventForm } from "@/components/admin/QuickEventForm";
import { getAdminCategories } from "@/actions/admin";
import { redirect } from "next/navigation";
import { requireAccess } from "@/lib/admin-auth";

export default async function CreateEventPage() {
  await requireAccess("events:write");
  const categories = (await getAdminCategories().catch(() => redirect("/login"))).filter((c) => !c.isArchived);
  return <QuickEventForm categories={categories} />;
}

import { getAdminCategories } from "@/actions/admin";
import { CategoriesClient } from "./CategoriesClient";
import { requireAccess } from "@/lib/admin-auth";

export default async function AdminCategoriesPage() {
  await requireAccess("categories");
  const categories = await getAdminCategories();

  return <CategoriesClient initialCategories={categories} />;
}

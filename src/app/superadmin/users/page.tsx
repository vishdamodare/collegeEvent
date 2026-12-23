import { requireSuperAdmin } from "@/lib/superadmin";
import {
  getSuperAdminUsersActivity,
  type ActivityFilter,
  type ActivitySort,
  type RoleFilter,
} from "@/lib/activity";
import { UsersActivityClient } from "@/components/superadmin/UsersActivityClient";

export const dynamic = "force-dynamic";

const ROLE_FILTERS: readonly RoleFilter[] = ["ALL", "STUDENT", "ORGANIZER", "SUPER_ADMIN"];
const TIER_FILTERS: readonly ActivityFilter[] = ["ALL", "FREQUENT", "OCCASIONAL", "RARE"];
const SORT_OPTIONS: readonly ActivitySort[] = [
  "last_active",
  "most_visits",
  "active_days",
  "newest",
  "oldest",
];

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; tier?: string; online?: string; sort?: string; q?: string }>;
}) {
  await requireSuperAdmin();
  const params = await searchParams;

  const role: RoleFilter = ROLE_FILTERS.includes(params.role as RoleFilter)
    ? (params.role as RoleFilter)
    : "ALL";
  const tier: ActivityFilter = TIER_FILTERS.includes(params.tier as ActivityFilter)
    ? (params.tier as ActivityFilter)
    : "ALL";
  const onlineOnly = params.online === "1" || params.online === "true";
  const sort: ActivitySort = SORT_OPTIONS.includes(params.sort as ActivitySort)
    ? (params.sort as ActivitySort)
    : "last_active";
  const query = (params.q ?? "").trim().slice(0, 80);

  const data = await getSuperAdminUsersActivity({
    role,
    tier,
    online: onlineOnly,
    sort,
    q: query,
    limit: 100,
  });

  return (
    <UsersActivityClient
      stats={data.stats}
      roleCounts={data.roleCounts}
      users={data.users.map((u) => ({
        ...u,
        createdAt: u.createdAt.toISOString(),
        firstVisitAt: u.firstVisitAt ? u.firstVisitAt.toISOString() : null,
        lastVisitAt: u.lastVisitAt ? u.lastVisitAt.toISOString() : null,
      }))}
      totalMatched={data.totalMatched}
      role={role}
      tier={tier}
      onlineOnly={onlineOnly}
      sort={sort}
      query={query}
    />
  );
}

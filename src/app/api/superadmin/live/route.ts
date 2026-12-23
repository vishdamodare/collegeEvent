import { NextResponse } from "next/server";
import { requireSuperAdminApi } from "@/lib/superadmin";
import {
  checkedInCountQuery,
  getRealtime,
  onlineUsersQuery,
  registrationCountQuery,
  userCountQuery,
} from "@/lib/realtime";

export const dynamic = "force-dynamic";

/**
 * POST: returns sealed Neon Realtime live queries for Super Admin dashboards
 * (online presence, total users, active registrations, and checked-in count).
 */
export async function POST() {
  const authResult = await requireSuperAdminApi();
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  const rt = getRealtime();
  if (!rt) {
    return NextResponse.json({ error: "Realtime is not configured" }, { status: 503 });
  }

  const [onlineUsers, userCount, registrationCount, checkedInCount] = await Promise.all([
    rt.seal({ query: onlineUsersQuery() }),
    rt.seal({ query: userCountQuery() }),
    rt.seal({ query: registrationCountQuery() }),
    rt.seal({ query: checkedInCountQuery() }),
  ]);

  return NextResponse.json(
    { onlineUsers, userCount, registrationCount, checkedInCount },
    { headers: { "Cache-Control": "no-store" } }
  );
}

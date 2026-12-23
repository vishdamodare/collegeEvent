import { NextResponse } from "next/server";
import { requireSuperAdminApi } from "@/lib/superadmin";
import { getRealtime, onlineUsersQuery } from "@/lib/realtime";

export const dynamic = "force-dynamic";

/** POST: returns a sealed Neon Realtime live query of currently online users for Super Admins only. */
export async function POST() {
  const authResult = await requireSuperAdminApi();
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  const rt = getRealtime();
  if (!rt) {
    return NextResponse.json({ error: "Realtime is not configured" }, { status: 503 });
  }

  const sealed = await rt.seal({ query: onlineUsersQuery() });
  return NextResponse.json(sealed, { headers: { "Cache-Control": "no-store" } });
}

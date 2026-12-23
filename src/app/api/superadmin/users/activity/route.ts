import { NextResponse } from "next/server";
import { requireSuperAdminApi } from "@/lib/superadmin";
import { getSuperAdminUsersActivity } from "@/lib/activity";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const authResult = await requireSuperAdminApi();
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const onlineParam = searchParams.get("online");
    const data = await getSuperAdminUsersActivity({
      role: searchParams.get("role") ?? undefined,
      tier: searchParams.get("tier") ?? undefined,
      online: onlineParam === "1" || onlineParam === "true",
      sort: searchParams.get("sort") ?? undefined,
      q: searchParams.get("q") ?? undefined,
      limit: Number(searchParams.get("limit") ?? "100") || 100,
    });
    return NextResponse.json(data);
  } catch (error) {
    console.error("[superadmin-activity] Failed to fetch users activity:", error);
    return NextResponse.json({ error: "Failed to load activity analytics" }, { status: 500 });
  }
}

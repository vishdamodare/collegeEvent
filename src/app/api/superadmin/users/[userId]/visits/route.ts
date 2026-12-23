import { NextResponse } from "next/server";
import { requireSuperAdminApi } from "@/lib/superadmin";
import { getSuperAdminUserVisitHistory } from "@/lib/activity";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ userId: string }> }
) {
  const authResult = await requireSuperAdminApi();
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  const { userId } = await context.params;
  if (!userId) {
    return NextResponse.json({ error: "Missing userId" }, { status: 400 });
  }

  try {
    const history = await getSuperAdminUserVisitHistory(userId);
    if (!history) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    return NextResponse.json(history);
  } catch (error) {
    console.error("[superadmin-activity] Failed to fetch user visit history:", error);
    return NextResponse.json({ error: "Failed to load visit history" }, { status: 500 });
  }
}

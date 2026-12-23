import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { recordUserVisit } from "@/lib/activity";

/**
 * Lightweight heartbeat endpoint called by ActivityTracker for signed-in users.
 * Enforces a 30-minute inactivity window server-side and skips writes within 5 minutes.
 */
export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let path: string | null = null;
    try {
      const body = (await request.json()) as { path?: unknown };
      if (typeof body?.path === "string") path = body.path;
    } catch {
      // Empty or non-JSON body is fine
    }

    const result = await recordUserVisit(session.user.id, { path, source: "session" });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("[activity] Failed to record visit:", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

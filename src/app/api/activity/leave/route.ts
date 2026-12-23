import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { markUserOffline } from "@/lib/activity";

/**
 * Instant offline beacon called via `navigator.sendBeacon` when a signed-in user
 * hides/closes their last open tab on the website.
 */
export async function POST() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const updated = await markUserOffline(session.user.id);
    return NextResponse.json({ ok: true, updated });
  } catch (error) {
    console.error("[activity] Failed to mark user offline:", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

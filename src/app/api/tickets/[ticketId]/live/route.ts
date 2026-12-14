import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { getRealtime, ticketCheckInQuery } from "@/lib/realtime";

/** POST: returns a sealed live query for the signed-in owner's ticket. Also used to renew it before it expires. */
export async function POST(_req: Request, ctx: { params: Promise<{ ticketId: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rt = getRealtime();
  if (!rt) return NextResponse.json({ error: "Realtime is not configured" }, { status: 503 });
  const { ticketId } = await ctx.params;
  const sealed = await rt.seal({ query: ticketCheckInQuery(ticketId, session.user.id) });
  return NextResponse.json(sealed, { headers: { "Cache-Control": "no-store" } });
}

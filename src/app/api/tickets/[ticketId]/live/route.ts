import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { realtime, ticketCheckInQuery } from "@/lib/realtime";

/** POST: returns a sealed live query for the signed-in owner's ticket. Also used to renew it before it expires. */
export async function POST(_req: Request, ctx: { params: Promise<{ ticketId: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { ticketId } = await ctx.params;
  const sealed = await realtime.seal({ query: ticketCheckInQuery(ticketId, session.user.id) });
  return NextResponse.json(sealed, { headers: { "Cache-Control": "no-store" } });
}

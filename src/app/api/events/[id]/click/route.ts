import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!id || id.length > 64) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    const updated = await prisma.event.updateMany({
      where: { id, status: { in: ["PUBLISHED", "COMPLETED"] } },
      data: { clickCount: { increment: 1 } },
    });
    return NextResponse.json({ ok: updated.count > 0 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

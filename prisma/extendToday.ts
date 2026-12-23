// One-off: keep the Atharva events (TECHITHON'27, Project Friday 50) live until 13 Dec, 11:59 PM IST. Merges into details; changes nothing else.
// Run: npx tsx prisma/extendToday.ts
import "dotenv/config";
import { prisma } from "../src/lib/prisma";

const END = "2026-12-13T23:59:00+05:30";

async function main() {
  for (const slug of ["techithon-27", "project-friday-50"]) {
    const ev = await prisma.event.findUnique({ where: { slug }, select: { id: true, date: true, status: true, isClosed: true, details: true } });
    if (!ev) { console.log(slug, "not found"); continue; }
    const details = (ev.details ?? {}) as Record<string, unknown>;
    const schedule = (details.schedule ?? {}) as Record<string, unknown>;
    console.log(slug, { date: ev.date.toISOString(), status: ev.status, isClosed: ev.isClosed, keys: Object.keys(details), scheduleBefore: schedule });
    await prisma.event.update({ where: { id: ev.id }, data: { details: { ...details, schedule: { ...schedule, end: END, ...(schedule.registrationCloses ? { registrationCloses: END } : {}) } } } });
    const after = await prisma.event.findUnique({ where: { id: ev.id }, select: { details: true } });
    const d = after?.details as Record<string, unknown>;
    console.log(slug, "after", { keys: Object.keys(d), schedule: d.schedule });
  }
}

main().finally(() => prisma.$disconnect());

import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/superadmin";
import { Monogram } from "@/components/superadmin/Controls";

export const dynamic = "force-dynamic";

const dt = (d: Date) => d.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

/** Who pressed "Register" on events whose sign-up happens on an outside site (IIT Bombay fests etc.). Login is required to click. */
export default async function OutsideRegistrationsPage() {
  await requireSuperAdmin();

  const [pairs, recent] = await Promise.all([
    // one row per (event, user): row count = unique people, summed _count = total clicks
    prisma.externalRegistrationClick.groupBy({ by: ["eventId", "userId"], _count: true }),
    prisma.externalRegistrationClick.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        event: { select: { title: true, slug: true } },
        user: { select: { name: true, email: true, studentProfile: { select: { college: true, phoneNumber: true } } } },
      },
    }),
  ]);

  const perEvent = new Map<string, { people: number; clicks: number }>();
  for (const p of pairs) {
    const e = perEvent.get(p.eventId) ?? { people: 0, clicks: 0 };
    e.people += 1;
    e.clicks += p._count;
    perEvent.set(p.eventId, e);
  }
  const events = await prisma.event.findMany({ where: { id: { in: [...perEvent.keys()] } }, select: { id: true, title: true, slug: true } });
  const rows = events.map((e) => ({ ...e, ...perEvent.get(e.id)! })).sort((a, b) => b.people - a.people);
  const totalPeople = new Set(pairs.map((p) => p.userId)).size;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-anton text-[34px] uppercase tracking-wide leading-none">Outside signups</h1>
        <p className="text-sa-fg/50 text-[14px] mt-2 max-w-2xl">
          People who logged in to CollegeEvent and pressed Register on an event that signs up on an official outside link. We can&apos;t see whether they finished
          there, so this counts intent to register.
        </p>
      </header>

      <section aria-label="Totals" className="grid grid-cols-2 gap-3 max-w-md">
        <div className="rounded-2xl border border-sa-fg/10 p-4"><p className="text-[12px] text-sa-fg/45">People</p><p className="font-anton text-[30px] leading-none mt-1">{totalPeople}</p></div>
        <div className="rounded-2xl border border-sa-fg/10 p-4"><p className="text-[12px] text-sa-fg/45">Register clicks</p><p className="font-anton text-[30px] leading-none mt-1">{pairs.reduce((n, p) => n + p._count, 0)}</p></div>
      </section>

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-sa-fg/15 p-10 text-center text-sa-fg/50">No one has pressed Register on an outside-signup event yet.</p>
      ) : (
        <>
          <section aria-label="By event">
            <h2 className="text-[15px] font-semibold mb-3">By event</h2>
            <div className="rounded-2xl border border-sa-fg/10 overflow-hidden divide-y divide-sa-fg/10">
              {rows.map((r) => (
                <div key={r.id} className="flex items-center gap-4 px-5 py-3.5">
                  <Link href={`/events/${r.slug}`} target="_blank" className="min-w-0 flex-1 truncate font-semibold hover:underline">{r.title}</Link>
                  <span className="text-[13.5px] text-sa-fg/70 whitespace-nowrap">{r.people} {r.people === 1 ? "person" : "people"}</span>
                  <span className="text-[13px] text-sa-fg/45 whitespace-nowrap">{r.clicks} {r.clicks === 1 ? "click" : "clicks"}</span>
                </div>
              ))}
            </div>
          </section>

          <section aria-label="Recent clicks">
            <h2 className="text-[15px] font-semibold mb-3">Latest 100</h2>
            <div className="rounded-2xl border border-sa-fg/10 overflow-hidden divide-y divide-sa-fg/10">
              {recent.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3">
                  <Monogram name={c.user.name} size={34} />
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="font-semibold truncate">{c.user.name}</p>
                    <p className="text-[12.5px] text-sa-fg/50 truncate">{c.user.email}{c.user.studentProfile?.college ? ` · ${c.user.studentProfile.college}` : ""}{c.user.studentProfile?.phoneNumber ? ` · ${c.user.studentProfile.phoneNumber}` : ""}</p>
                  </div>
                  <Link href={`/events/${c.event.slug}`} target="_blank" className="text-[13.5px] text-sa-fg/80 hover:underline truncate max-w-64">{c.event.title}</Link>
                  <time dateTime={c.createdAt.toISOString()} className="text-[12.5px] text-sa-fg/45 whitespace-nowrap">{dt(c.createdAt)}</time>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

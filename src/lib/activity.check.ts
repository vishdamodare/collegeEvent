import "dotenv/config";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import {
  classifyActivityTier,
  getSuperAdminUserVisitHistory,
  getSuperAdminUsersActivity,
  istDayKey,
  markUserOffline,
  recordUserVisit,
} from "@/lib/activity";

const eq = (a: unknown, b: unknown, msg: string) => {
  if (JSON.stringify(a) !== JSON.stringify(b)) {
    throw new Error(`FAIL ${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
  }
  console.log("ok  ", msg);
};

const assert = (cond: boolean, msg: string) => {
  if (!cond) throw new Error(`FAIL ${msg}`);
  console.log("ok  ", msg);
};

function runClassificationChecks() {
  eq(classifyActivityTier(0), "RARE", "0 active days -> RARE");
  eq(classifyActivityTier(1), "RARE", "1 active day -> RARE");
  eq(classifyActivityTier(2), "OCCASIONAL", "2 active days -> OCCASIONAL");
  eq(classifyActivityTier(4), "OCCASIONAL", "4 active days -> OCCASIONAL");
  eq(classifyActivityTier(5), "FREQUENT", "5 active days -> FREQUENT");
  eq(classifyActivityTier(12), "FREQUENT", "12 active days -> FREQUENT");
}

async function runDatabaseChecks() {
  const ts = Date.now();
  const createdUserIds: string[] = [];

  try {
    // 1. 30-minute inactivity window & 5-minute heartbeat throttle
    const u1 = await prisma.user.create({
      data: {
        name: "Activity Window Tester",
        email: `activity-test-1-${ts}@example.invalid`,
        role: "STUDENT",
        emailVerified: true,
      },
    });
    createdUserIds.push(u1.id);

    const t0 = new Date(ts);
    const r0 = await recordUserVisit(u1.id, { path: "/", source: "login", now: t0 });
    eq(r0.isNewVisit, true, "first visit creates a visit record");

    // 20s later: rapid navigation within 45s -> 0 DB writes, no new visit
    const r20s = await recordUserVisit(u1.id, { path: "/events", source: "session", now: new Date(ts + 20_000) });
    eq(r20s, { isNewVisit: false, refreshed: false }, "navigation within 45s triggers 0 writes");

    // 10 min later: active refresh -> updates lastSeenAt/lastVisitAt without new visit
    const t10m = new Date(ts + 10 * 60_000);
    const r10m = await recordUserVisit(u1.id, { path: "/colleges", source: "session", now: t10m });
    eq(r10m, { isNewVisit: false, refreshed: true }, "activity at 10m refreshes session without new visit");

    // 35 min from t0 (only 25m after t10m) -> still inside 30m inactivity window!
    const t35m = new Date(ts + 35 * 60_000);
    const r35m = await recordUserVisit(u1.id, { path: "/dashboard", source: "session", now: t35m });
    eq(r35m, { isNewVisit: false, refreshed: true }, "25m after last activity is not a new visit");

    // 66 min from t0 (31m after t35m) -> >= 30m inactivity -> new visit!
    const t66m = new Date(ts + 66 * 60_000);
    const r66m = await recordUserVisit(u1.id, { path: "/events", source: "session", now: t66m });
    eq(r66m.isNewVisit, true, "returning after 31m inactivity creates visit #2");

    // Concurrent calls after another 40m -> only 1 new visit created
    const t106m = new Date(ts + 106 * 60_000);
    const [raceA, raceB] = await Promise.all([
      recordUserVisit(u1.id, { path: "/", source: "session", now: t106m }),
      recordUserVisit(u1.id, { path: "/", source: "session", now: t106m }),
    ]);
    eq([raceA.isNewVisit, raceB.isNewVisit].filter(Boolean).length, 1, "concurrent race creates exactly 1 visit");

    const savedU1 = await prisma.user.findUnique({ where: { id: u1.id } });
    eq(savedU1?.totalVisits, 3, "totalVisits is 3");
    eq(savedU1?.firstVisitAt?.getTime(), t0.getTime(), "firstVisitAt matches initial visit");
    eq(savedU1?.lastVisitAt?.getTime(), t106m.getTime(), "lastVisitAt matches latest visit");

    // 2. Active days classification (Frequent: 5+ days, Occasional: 2-4 days, Rare: 0-1 days)
    const uFreq = await prisma.user.create({
      data: {
        name: "Frequent Visitor",
        email: `activity-freq-${ts}@example.invalid`,
        role: "STUDENT",
        emailVerified: true,
      },
    });
    createdUserIds.push(uFreq.id);

    for (let dayOffset = 0; dayOffset < 5; dayOffset++) {
      const visitTime = new Date(ts - dayOffset * 24 * 60 * 60 * 1000);
      await prisma.userVisit.create({
        data: {
          userId: uFreq.id,
          visitedAt: visitTime,
          lastSeenAt: visitTime,
          dayKey: istDayKey(visitTime),
          path: "/events",
          source: "session",
        },
      });
    }
    await prisma.user.update({
      where: { id: uFreq.id },
      data: { totalVisits: 5, firstVisitAt: new Date(ts - 4 * 864e5), lastVisitAt: new Date(ts) },
    });

    const dash = await getSuperAdminUsersActivity({ q: `activity-freq-${ts}`, tier: "FREQUENT" });
    eq(dash.users.length, 1, "Frequent user returned when filtering by FREQUENT");
    eq(dash.users[0]?.tier, "FREQUENT", "5 distinct active days classified as FREQUENT");
    eq(dash.users[0]?.activeDays30d, 5, "activeDays30d is 5");
    eq(dash.users[0]?.visitsLast30d, 5, "visitsLast30d is 5");

    const hist = await getSuperAdminUserVisitHistory(u1.id);
    eq(hist?.visits.length, 3, "visit history returns 3 visit rows for u1");
    eq(hist?.user.tier, "RARE", "1 distinct active day classified as RARE");

    // 2b. Active Now ("online") filter & instant offline / resume
    await prisma.user.update({ where: { id: uFreq.id }, data: { isOnlineNow: true } });
    const onlineDash = await getSuperAdminUsersActivity({ q: `activity-freq-${ts}`, online: true });
    eq(onlineDash.users.length, 1, "online filter finds currently active user");
    eq(onlineDash.users[0]?.isOnline, true, "user seen now is marked isOnline=true");
    assert(onlineDash.stats.activeNowUsers >= 1, "stats.activeNowUsers counts online users");

    // Instant offline (tab close / leave beacon)
    eq(await markUserOffline(uFreq.id), true, "markUserOffline sets isOnlineNow=false immediately");
    const offlineDash = await getSuperAdminUsersActivity({ q: `activity-freq-${ts}`, online: true });
    eq(offlineDash.users.length, 0, "user disappears from online filter immediately after leave");

    // Instant resume within 30m: flips isOnlineNow=true WITHOUT incrementing totalVisits
    const resume = await recordUserVisit(uFreq.id, { path: "/", source: "session", now: new Date(ts + 10_000) });
    eq(resume.isNewVisit, false, "resuming within 30m does not count as a new visit");
    eq(resume.refreshed, true, "resuming within 30m flips user back online immediately");
    const resumedUser = await prisma.user.findUnique({ where: { id: uFreq.id } });
    eq(resumedUser?.totalVisits, 5, "totalVisits unchanged after tab switch/resume");
    eq(resumedUser?.isOnlineNow, true, "isOnlineNow flipped back to true immediately");

    // 3. Better Auth session.create hook records login visit automatically
    const uHook = await prisma.user.create({
      data: {
        name: "Session Hook Tester",
        email: `activity-hook-${ts}@example.invalid`,
        role: "STUDENT",
        emailVerified: true,
      },
    });
    createdUserIds.push(uHook.id);

    const ctx = await auth.$context;
    await ctx.internalAdapter.createSession(uHook.id);
    for (let i = 0; i < 20; i++) {
      const check = await prisma.user.findUnique({ where: { id: uHook.id }, select: { totalVisits: true } });
      if ((check?.totalVisits ?? 0) >= 1) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    const savedHook = await prisma.user.findUnique({ where: { id: uHook.id } });
    eq(savedHook?.totalVisits, 1, "Better Auth session.create hook recorded login visit");
    assert(Boolean(savedHook?.lastVisitAt), "lastVisitAt set on session creation");
  } finally {
    if (createdUserIds.length) {
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
  }
}

(async () => {
  runClassificationChecks();
  if (process.argv.includes("--with-db")) {
    await runDatabaseChecks();
  }
  console.log("all activity tracking checks passed");
  process.exit(0);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

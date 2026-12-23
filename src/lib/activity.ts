import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { fuzzyRank } from "@/lib/fuzzy";

export const VISIT_INACTIVITY_MS = 30 * 60 * 1000; // 30 minutes
export const VISIT_HEARTBEAT_WRITE_MS = 45 * 1000; // throttle active-session DB updates to every 45 sec
export const ACTIVE_NOW_WINDOW_MS = 2 * 60 * 1000; // fallback window if browser disconnects without leave beacon
export const ACTIVITY_WINDOW_DAYS = 30;

export type ActivityTier = "FREQUENT" | "OCCASIONAL" | "RARE";
export type VisitSource = "login" | "session";

/** Formats a Date as an IST calendar date key (`YYYY-MM-DD`). */
export function istDayKey(date: Date = new Date()): string {
  return date.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

/** Classifies a user based on distinct active days in the last 30 days. */
export function classifyActivityTier(activeDays30d: number): ActivityTier {
  if (activeDays30d >= 5) return "FREQUENT";
  if (activeDays30d >= 2) return "OCCASIONAL";
  return "RARE";
}

function sanitizePath(path?: string | null): string | null {
  if (!path) return null;
  const trimmed = path.trim();
  if (!trimmed.startsWith("/")) return null;
  return trimmed.slice(0, 200);
}

/**
 * Records user activity using a strict 30-minute inactivity window:
 * - Returns `isNewVisit: true` and creates a `UserVisit` row only if the user has no prior visit
 *   or >= 30 minutes have passed since `lastVisitAt`.
 * - Within 30 minutes, updates `lastVisitAt` / `lastSeenAt` at most once every 5 minutes so rapid
 *   page navigation does not create unnecessary DB writes.
 */
export async function recordUserVisit(
  userId: string,
  options?: { path?: string | null; source?: VisitSource; now?: Date }
): Promise<{ isNewVisit: boolean; refreshed: boolean }> {
  if (!userId) return { isNewVisit: false, refreshed: false };

  const now = options?.now ?? new Date();
  const cutoff30m = new Date(now.getTime() - VISIT_INACTIVITY_MS);
  const cutoff5m = new Date(now.getTime() - VISIT_HEARTBEAT_WRITE_MS);
  const cleanPath = sanitizePath(options?.path);
  const source = options?.source ?? "session";

  // Atomic row-level claim: only one concurrent request can open a new visit after >= 30m inactivity.
  const startedNewVisit = await prisma.user.updateMany({
    where: {
      id: userId,
      OR: [{ lastVisitAt: null }, { lastVisitAt: { lte: cutoff30m } }],
    },
    data: {
      isOnlineNow: true,
      lastVisitAt: now,
      totalVisits: { increment: 1 },
    },
  });

  if (startedNewVisit.count === 1) {
    await Promise.all([
      prisma.user.updateMany({
        where: { id: userId, firstVisitAt: null },
        data: { firstVisitAt: now },
      }),
      prisma.userVisit.create({
        data: {
          userId,
          visitedAt: now,
          lastSeenAt: now,
          dayKey: istDayKey(now),
          path: cleanPath,
          source,
        },
      }),
    ]);
    return { isNewVisit: true, refreshed: false };
  }

  // Still inside the 30m session window: flip isOnlineNow=true immediately on resume or refresh every 45s.
  const refreshed = await prisma.user.updateMany({
    where: {
      id: userId,
      lastVisitAt: { gt: cutoff30m },
      OR: [{ isOnlineNow: false }, { lastVisitAt: { lte: cutoff5m } }],
    },
    data: { isOnlineNow: true, lastVisitAt: now },
  });

  if (refreshed.count === 1) {
    const latestVisit = await prisma.userVisit.findFirst({
      where: { userId },
      orderBy: { visitedAt: "desc" },
      select: { id: true },
    });
    if (latestVisit) {
      await prisma.userVisit.update({
        where: { id: latestVisit.id },
        data: { lastSeenAt: now },
      });
    }
    return { isNewVisit: false, refreshed: true };
  }

  return { isNewVisit: false, refreshed: false };
}

/** Immediately marks a user offline when they close/leave all tabs or log out. */
export async function markUserOffline(userId: string): Promise<boolean> {
  if (!userId) return false;
  const res = await prisma.user.updateMany({
    where: { id: userId, isOnlineNow: true },
    data: { isOnlineNow: false },
  });
  return res.count > 0;
}

export type ActivitySort = "last_active" | "most_visits" | "active_days" | "newest" | "oldest";
export type ActivityFilter = "ALL" | ActivityTier;
export type RoleFilter = "ALL" | "STUDENT" | "ORGANIZER" | "SUPER_ADMIN";

export interface UserActivitySummary {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  provider: string | null;
  emailVerified: boolean;
  createdAt: Date;
  totalVisits: number;
  firstVisitAt: Date | null;
  lastVisitAt: Date | null;
  isOnline: boolean;
  activeDays30d: number;
  visitsLast30d: number;
  totalActiveDays: number;
  tier: ActivityTier;
}

export interface UsersActivityDashboardData {
  stats: {
    totalUsers: number;
    activeNowUsers: number;
    frequentUsers: number;
    occasionalUsers: number;
    rareUsers: number;
  };
  roleCounts: Record<UserRole, number>;
  users: UserActivitySummary[];
  totalMatched: number;
}

interface AggRow {
  userId: string;
  activeDays30d: number;
  visitsLast30d: number;
}

interface AllTimeDaysRow {
  userId: string;
  totalActiveDays: number;
}

/**
 * Queries Super Admin user activity statistics, filtered/sorted users, and 30-day classification
 * using indexed PostgreSQL aggregations (no N+1 queries).
 */
export async function getSuperAdminUsersActivity(params?: {
  role?: string;
  tier?: string;
  online?: boolean;
  sort?: string;
  q?: string;
  limit?: number;
}): Promise<UsersActivityDashboardData> {
  const roleFilter: RoleFilter =
    params?.role === "STUDENT" || params?.role === "ORGANIZER" || params?.role === "SUPER_ADMIN"
      ? params.role
      : "ALL";
  const tierFilter: ActivityFilter =
    params?.tier === "FREQUENT" || params?.tier === "OCCASIONAL" || params?.tier === "RARE"
      ? params.tier
      : "ALL";
  const onlineOnly = Boolean(params?.online);
  const sort: ActivitySort =
    params?.sort === "most_visits" ||
    params?.sort === "active_days" ||
    params?.sort === "newest" ||
    params?.sort === "oldest"
      ? params.sort
      : "last_active";
  const query = (params?.q ?? "").trim().slice(0, 80);
  const limit = Math.min(200, Math.max(1, params?.limit ?? 100));

  const nowMs = Date.now();
  const since30d = new Date(nowMs - ACTIVITY_WINDOW_DAYS * 24 * 60 * 60 * 1000);
  const activeNowCutoff = new Date(nowMs - ACTIVE_NOW_WINDOW_MS);

  const [roleGrouped, activeNowUsers, agg30d, userRows] = await Promise.all([
    prisma.user.groupBy({ by: ["role"], _count: true }),
    prisma.user.count({ where: { isOnlineNow: true, lastVisitAt: { gte: activeNowCutoff } } }),
    prisma.$queryRaw<AggRow[]>`
      SELECT
        "userId",
        COUNT(DISTINCT "dayKey")::int AS "activeDays30d",
        COUNT(*)::int AS "visitsLast30d"
      FROM "UserVisit"
      WHERE "visitedAt" >= ${since30d}
      GROUP BY "userId"
    `,
    prisma.user.findMany({
      where: roleFilter === "ALL" ? {} : { role: roleFilter as UserRole },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        provider: true,
        emailVerified: true,
        createdAt: true,
        totalVisits: true,
        firstVisitAt: true,
        lastVisitAt: true,
        isOnlineNow: true,
      },
    }),
  ]);

  const roleCounts: Record<UserRole, number> = {
    STUDENT: 0,
    ORGANIZER: 0,
    SUPER_ADMIN: 0,
  };
  for (const g of roleGrouped) roleCounts[g.role] = g._count;
  const totalUsers = roleCounts.STUDENT + roleCounts.ORGANIZER + roleCounts.SUPER_ADMIN;

  const map30d = new Map<string, { activeDays30d: number; visitsLast30d: number }>();
  let frequentUsers = 0;
  let occasionalUsers = 0;
  for (const r of agg30d) {
    const activeDays30d = Number(r.activeDays30d) || 0;
    const visitsLast30d = Number(r.visitsLast30d) || 0;
    map30d.set(r.userId, { activeDays30d, visitsLast30d });
    if (activeDays30d >= 5) frequentUsers += 1;
    else if (activeDays30d >= 2) occasionalUsers += 1;
  }
  const rareUsers = Math.max(0, totalUsers - frequentUsers - occasionalUsers);

  // Enrich with tier, online status & 30d metrics
  let enriched = userRows.map((u) => {
    const m = map30d.get(u.id);
    const activeDays30d = m?.activeDays30d ?? 0;
    const visitsLast30d = m?.visitsLast30d ?? 0;
    const isOnline =
      Boolean(u.isOnlineNow) &&
      !!u.lastVisitAt &&
      u.lastVisitAt.getTime() >= activeNowCutoff.getTime();
    return {
      ...u,
      isOnline,
      activeDays30d,
      visitsLast30d,
      totalActiveDays: activeDays30d, // overwritten for the displayed slice below
      tier: classifyActivityTier(activeDays30d),
    };
  });

  if (onlineOnly) {
    enriched = enriched.filter((u) => u.isOnline);
  }

  if (tierFilter !== "ALL") {
    enriched = enriched.filter((u) => u.tier === tierFilter);
  }

  if (query) {
    enriched = fuzzyRank(enriched, query, (u) => [{ text: u.name, weight: 2 }, u.email]);
  } else {
    enriched.sort((a, b) => {
      if (sort === "most_visits") {
        return (
          b.totalVisits - a.totalVisits ||
          b.activeDays30d - a.activeDays30d ||
          (b.lastVisitAt?.getTime() ?? 0) - (a.lastVisitAt?.getTime() ?? 0)
        );
      }
      if (sort === "active_days") {
        return (
          b.activeDays30d - a.activeDays30d ||
          b.visitsLast30d - a.visitsLast30d ||
          b.totalVisits - a.totalVisits
        );
      }
      if (sort === "newest") {
        return b.createdAt.getTime() - a.createdAt.getTime();
      }
      if (sort === "oldest") {
        return a.createdAt.getTime() - b.createdAt.getTime();
      }
      // "last_active": most recently active first, then newly joined
      const aLast = a.lastVisitAt?.getTime() ?? -1;
      const bLast = b.lastVisitAt?.getTime() ?? -1;
      if (bLast !== aLast) return bLast - aLast;
      return b.createdAt.getTime() - a.createdAt.getTime();
    });
  }

  const totalMatched = enriched.length;
  const sliced = enriched.slice(0, limit);

  // Fetch all-time distinct active days ONLY for the visible slice (at most 100-200 IDs)
  if (sliced.length > 0) {
    const ids = sliced.map((u) => u.id);
    const allTime = await prisma.$queryRaw<AllTimeDaysRow[]>`
      SELECT "userId", COUNT(DISTINCT "dayKey")::int AS "totalActiveDays"
      FROM "UserVisit"
      WHERE "userId" = ANY(${ids}::text[])
      GROUP BY "userId"
    `;
    const allTimeMap = new Map(allTime.map((r) => [r.userId, Number(r.totalActiveDays) || 0]));
    for (const u of sliced) {
      u.totalActiveDays = allTimeMap.get(u.id) ?? 0;
    }
  }

  return {
    stats: {
      totalUsers,
      activeNowUsers,
      frequentUsers,
      occasionalUsers,
      rareUsers,
    },
    roleCounts,
    users: sliced,
    totalMatched,
  };
}

/** Fetches a single user's activity metrics and visit history for the Super Admin detail view. */
export async function getSuperAdminUserVisitHistory(userId: string) {
  const since30d = new Date(Date.now() - ACTIVITY_WINDOW_DAYS * 24 * 60 * 60 * 1000);

  const [user, visits, agg30d, allTimeDays] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        provider: true,
        emailVerified: true,
        createdAt: true,
        totalVisits: true,
        firstVisitAt: true,
        lastVisitAt: true,
        isOnlineNow: true,
      },
    }),
    prisma.userVisit.findMany({
      where: { userId },
      orderBy: { visitedAt: "desc" },
      take: 50,
      select: {
        id: true,
        visitedAt: true,
        lastSeenAt: true,
        dayKey: true,
        path: true,
        source: true,
      },
    }),
    prisma.$queryRaw<{ activeDays30d: number; visitsLast30d: number }[]>`
      SELECT
        COUNT(DISTINCT "dayKey")::int AS "activeDays30d",
        COUNT(*)::int AS "visitsLast30d"
      FROM "UserVisit"
      WHERE "userId" = ${userId} AND "visitedAt" >= ${since30d}
    `,
    prisma.$queryRaw<{ totalActiveDays: number }[]>`
      SELECT COUNT(DISTINCT "dayKey")::int AS "totalActiveDays"
      FROM "UserVisit"
      WHERE "userId" = ${userId}
    `,
  ]);

  if (!user) return null;

  const activeDays30d = Number(agg30d[0]?.activeDays30d ?? 0);
  const visitsLast30d = Number(agg30d[0]?.visitsLast30d ?? 0);
  const totalActiveDays = Number(allTimeDays[0]?.totalActiveDays ?? 0);
  const isOnline =
    Boolean(user.isOnlineNow) &&
    !!user.lastVisitAt &&
    Date.now() - user.lastVisitAt.getTime() <= ACTIVE_NOW_WINDOW_MS;

  return {
    user: {
      ...user,
      isOnline,
      activeDays30d,
      visitsLast30d,
      totalActiveDays,
      tier: classifyActivityTier(activeDays30d),
    },
    visits,
  };
}

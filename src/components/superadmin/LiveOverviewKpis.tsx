"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RealtimeProvider, useLiveQuery } from "@neon/realtime-react";
import {
  fetchSuperAdminSealedBundle,
  getSuperAdminRealtimeClient,
  type SuperAdminSealedBundle,
} from "@/components/superadmin/realtimeClient";
import type { CountRow, OnlineUserRow } from "@/lib/realtime";

const FALLBACK_REFRESH_MS = 30_000;
const ACTIVE_FALLBACK_MS = 2 * 60 * 1000;

interface LiveOverviewKpisProps {
  adminName: string;
  initial: {
    activeNowUsers: number;
    totalUsers: number;
    newUsers7d: number;
    approvedOrganizers: number;
    pendingOrganizers: number;
    totalEvents: number;
    publishedEvents: number;
    upcomingEvents: number;
    activeEvents: number;
    inactiveEvents: number;
    registrations: number;
    checkedIn: number;
  };
}

function LiveCountWatcher({
  sealed,
  refreshKey,
  onCount,
}: {
  sealed: import("@neon/realtime/client").SealedLiveQuery<CountRow>;
  refreshKey: "userCount" | "registrationCount" | "checkedInCount";
  onCount: (total: number) => void;
}) {
  const refreshQuery = useCallback(
    () => fetchSuperAdminSealedBundle().then((b) => b[refreshKey]),
    [refreshKey]
  );
  const { data } = useLiveQuery(sealed, { refreshQuery });
  const prevRef = useRef<number | null>(null);

  useEffect(() => {
    const val = data?.[0]?.total;
    if (typeof val !== "number" || val === prevRef.current) return;
    prevRef.current = val;
    onCount(val);
  }, [data, onCount]);

  return null;
}

function LiveOnlineCountWatcher({
  sealed,
  onOnlineCount,
}: {
  sealed: import("@neon/realtime/client").SealedLiveQuery<OnlineUserRow>;
  onOnlineCount: (count: number) => void;
}) {
  const refreshQuery = useCallback(
    () => fetchSuperAdminSealedBundle().then((b) => b.onlineUsers),
    []
  );
  const { data } = useLiveQuery(sealed, { refreshQuery });
  const prevRef = useRef<number | null>(null);

  useEffect(() => {
    if (!data) return;
    const cutoff = Date.now() - ACTIVE_FALLBACK_MS;
    const count = data.filter(
      (r) => r.isOnlineNow && r.lastVisitAt && new Date(r.lastVisitAt).getTime() >= cutoff
    ).length;
    if (count === prevRef.current) return;
    prevRef.current = count;
    onOnlineCount(count);
  }, [data, onOnlineCount]);

  return null;
}

function StatCard({
  label,
  value,
  sub,
  href,
  pulse = false,
  accent = "",
}: {
  label: string;
  value: number | string;
  sub?: string;
  href?: string;
  pulse?: boolean;
  accent?: string;
}) {
  const body = (
    <div className="rounded-2xl border border-sa-fg/10 bg-gradient-to-b from-sa-fg/[0.05] to-transparent p-5 h-full hover:border-sa-fg/25 focus-visible:outline-2 transition">
      <p className="text-[13.5px] font-medium text-sa-fg/60 flex items-center gap-1.5">
        {pulse && <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />}
        {label}
      </p>
      <p className={`font-anton text-[44px] leading-none mt-3 tabular-nums ${accent}`}>
        {typeof value === "number" ? value.toLocaleString("en-IN") : value}
      </p>
      {sub && <p className="text-[12.5px] text-sa-fg/50 mt-2">{sub}</p>}
    </div>
  );
  return href ? (
    <Link
      href={href}
      className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-[var(--color-lime)]"
    >
      {body}
    </Link>
  ) : (
    body
  );
}

export function LiveOverviewKpis({ adminName, initial }: LiveOverviewKpisProps) {
  const router = useRouter();
  const [bundle, setBundle] = useState<SuperAdminSealedBundle | null>(null);
  const [liveActiveNow, setLiveActiveNow] = useState<number | null>(null);
  const [liveUsers, setLiveUsers] = useState<number | null>(null);
  const [liveRegs, setLiveRegs] = useState<number | null>(null);
  const [liveCheckedIn, setLiveCheckedIn] = useState<number | null>(null);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleRouterRefresh = useCallback(() => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 350);
  }, [router]);

  useEffect(() => {
    return () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_NEON_REALTIME_URL) return;
    let active = true;
    fetchSuperAdminSealedBundle()
      .then((b) => {
        if (active) setBundle(b);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, FALLBACK_REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router]);

  const handleUsersChange = useCallback(
    (total: number) => {
      setLiveUsers(total);
      if (total !== initial.totalUsers) scheduleRouterRefresh();
    },
    [initial.totalUsers, scheduleRouterRefresh]
  );

  const handleRegsChange = useCallback(
    (total: number) => {
      setLiveRegs(total);
      if (total !== initial.registrations) scheduleRouterRefresh();
    },
    [initial.registrations, scheduleRouterRefresh]
  );

  const handleCheckedInChange = useCallback(
    (total: number) => {
      setLiveCheckedIn(total);
      if (total !== initial.checkedIn) scheduleRouterRefresh();
    },
    [initial.checkedIn, scheduleRouterRefresh]
  );

  const activeNowUsers = liveActiveNow ?? initial.activeNowUsers;
  const totalUsers = liveUsers ?? initial.totalUsers;
  const registrations = liveRegs ?? initial.registrations;
  const checkedIn = liveCheckedIn ?? initial.checkedIn;
  // Adjust 7d delta smoothly as brand-new signups arrive before router.refresh() completes
  const newUsersDelta = Math.max(0, totalUsers - initial.totalUsers);
  const newUsers7d = initial.newUsers7d + newUsersDelta;

  return (
    <>
      {bundle && process.env.NEXT_PUBLIC_NEON_REALTIME_URL && (
        <RealtimeProvider client={getSuperAdminRealtimeClient()}>
          <LiveOnlineCountWatcher sealed={bundle.onlineUsers} onOnlineCount={setLiveActiveNow} />
          <LiveCountWatcher sealed={bundle.userCount} refreshKey="userCount" onCount={handleUsersChange} />
          <LiveCountWatcher sealed={bundle.registrationCount} refreshKey="registrationCount" onCount={handleRegsChange} />
          <LiveCountWatcher sealed={bundle.checkedInCount} refreshKey="checkedInCount" onCount={handleCheckedInChange} />
        </RealtimeProvider>
      )}

      <header>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-anton text-[34px] sm:text-[40px] uppercase tracking-wide leading-none">
            Platform overview
          </h1>
          <span
            title="Updates automatically over Neon Realtime without page refresh"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-[11.5px] font-semibold"
          >
            <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Live
          </span>
        </div>
        <p className="text-sa-fg/50 text-[14px] mt-2">
          Welcome, {adminName}. Here&apos;s how CollegeEvent is doing right now.
        </p>
      </header>

      <section aria-label="Key numbers" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        <StatCard
          label="Active Now"
          value={activeNowUsers}
          sub="Live on website right now"
          href="/superadmin/users?online=1"
          pulse
          accent="text-emerald-400"
        />
        <StatCard
          label="Users"
          value={totalUsers}
          sub={`${newUsers7d} new in the last 7 days`}
          href="/superadmin/users"
        />
        <StatCard
          label="Organizers"
          value={initial.approvedOrganizers}
          sub={
            initial.pendingOrganizers
              ? `${initial.pendingOrganizers} waiting for approval`
              : "None waiting"
          }
          href="/superadmin/organizers"
        />
        <StatCard
          label="Events"
          value={initial.totalEvents}
          sub={`${initial.activeEvents} active · ${initial.inactiveEvents} inactive`}
          href="/superadmin/events"
        />
        <StatCard
          label="Active Events"
          value={initial.activeEvents}
          sub="Live & upcoming on site"
          href="/superadmin/events?status=ACTIVE"
          accent="text-emerald-400"
        />
        <StatCard
          label="Inactive Events"
          value={initial.inactiveEvents}
          sub="Ended, draft, archived & cancelled"
          href="/superadmin/events?status=INACTIVE"
          accent="text-sa-fg/70"
        />
        <StatCard
          label="Registrations"
          value={registrations}
          sub={`${checkedIn} checked in`}
          href="/superadmin/participants"
        />
      </section>
    </>
  );
}

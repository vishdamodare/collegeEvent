"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RealtimeProvider, useLiveQuery } from "@neon/realtime-react";
import { Activity, Clock, History, Loader2, RefreshCw, Search, X } from "lucide-react";
import { Monogram, StatusBadge } from "@/components/superadmin/Controls";
import {
  fetchSuperAdminSealedBundle,
  getSuperAdminRealtimeClient,
  type SuperAdminSealedBundle,
} from "@/components/superadmin/realtimeClient";
import type { ActivityFilter, ActivitySort, ActivityTier, RoleFilter } from "@/lib/activity";

export interface SerializedUserActivity {
  id: string;
  name: string;
  email: string;
  role: string;
  provider: string | null;
  emailVerified: boolean;
  createdAt: string;
  totalVisits: number;
  firstVisitAt: string | null;
  lastVisitAt: string | null;
  isOnline: boolean;
  activeDays30d: number;
  visitsLast30d: number;
  totalActiveDays: number;
  tier: ActivityTier;
}

interface VisitRecord {
  id: string;
  visitedAt: string;
  lastSeenAt: string;
  dayKey: string;
  path: string | null;
  source: string;
}

interface VisitHistoryResponse {
  user: SerializedUserActivity;
  visits: VisitRecord[];
}

interface LiveStats {
  totalUsers: number;
  activeNowUsers: number;
  frequentUsers: number;
  occasionalUsers: number;
  rareUsers: number;
}

interface FilterState {
  role: RoleFilter;
  tier: ActivityFilter;
  onlineOnly: boolean;
  sort: ActivitySort;
  query: string;
}

interface UsersActivityPayload {
  stats: LiveStats;
  roleCounts: {
    STUDENT: number;
    ORGANIZER: number;
    SUPER_ADMIN: number;
  };
  users: SerializedUserActivity[];
  totalMatched: number;
}

interface UsersActivityClientProps {
  stats: LiveStats;
  roleCounts: {
    STUDENT: number;
    ORGANIZER: number;
    SUPER_ADMIN: number;
  };
  users: SerializedUserActivity[];
  totalMatched: number;
  role: RoleFilter;
  tier: ActivityFilter;
  onlineOnly: boolean;
  sort: ActivitySort;
  query: string;
}

const LIVE_POLL_MS = 30_000;
const ACTIVE_FALLBACK_MS = 2 * 60 * 1000;

function LivePresenceWatcher({
  bundle,
  onPresenceChange,
  onUserCountChange,
}: {
  bundle: SuperAdminSealedBundle;
  onPresenceChange: (onlineIds: string[]) => void;
  onUserCountChange: (total: number) => void;
}) {
  const refreshOnline = useCallback(
    () => fetchSuperAdminSealedBundle().then((b) => b.onlineUsers),
    []
  );
  const refreshCount = useCallback(
    () => fetchSuperAdminSealedBundle().then((b) => b.userCount),
    []
  );
  const { data: onlineRows } = useLiveQuery(bundle.onlineUsers, { refreshQuery: refreshOnline });
  const { data: countRows } = useLiveQuery(bundle.userCount, { refreshQuery: refreshCount });
  const lastSignature = useRef<string>("");
  const lastCount = useRef<number | null>(null);

  useEffect(() => {
    if (!onlineRows) return;
    const cutoff = Date.now() - ACTIVE_FALLBACK_MS;
    const activeIds = onlineRows
      .filter((r) => r.isOnlineNow && r.lastVisitAt && new Date(r.lastVisitAt).getTime() >= cutoff)
      .map((r) => r.id)
      .sort();
    const sig = activeIds.join(",");
    if (sig !== lastSignature.current) {
      lastSignature.current = sig;
      onPresenceChange(activeIds);
    }
  }, [onlineRows, onPresenceChange]);

  useEffect(() => {
    const val = countRows?.[0]?.total;
    if (typeof val !== "number" || val === lastCount.current) return;
    lastCount.current = val;
    onUserCountChange(val);
  }, [countRows, onUserCountChange]);

  return null;
}

const ROLE_TABS: { key: RoleFilter; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "STUDENT", label: "Students" },
  { key: "ORGANIZER", label: "Organizers" },
  { key: "SUPER_ADMIN", label: "Super admins" },
];

const TIER_TABS: { key: ActivityFilter; label: string; hint: string }[] = [
  { key: "ALL", label: "All activity", hint: "Every user" },
  { key: "FREQUENT", label: "Frequent", hint: "5+ active days / 30d" },
  { key: "OCCASIONAL", label: "Occasional", hint: "2–4 active days / 30d" },
  { key: "RARE", label: "Rare", hint: "0–1 active days / 30d" },
];

const TIER_STYLE: Record<ActivityTier, string> = {
  FREQUENT: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  OCCASIONAL: "bg-amber-400/15 text-amber-300 border-amber-400/30",
  RARE: "bg-sa-fg/5 text-sa-fg/55 border-sa-fg/15",
};

const TIER_LABEL: Record<ActivityTier, string> = {
  FREQUENT: "Frequent",
  OCCASIONAL: "Occasional",
  RARE: "Rare",
};

function ActivityBadge({ tier }: { tier: ActivityTier }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold uppercase tracking-wide ${TIER_STYLE[tier]}`}>
      <span className={`size-1.5 rounded-full ${tier === "FREQUENT" ? "bg-emerald-400" : tier === "OCCASIONAL" ? "bg-amber-300" : "bg-sa-fg/40"}`} />
      {TIER_LABEL[tier]}
    </span>
  );
}

function OnlineBadge() {
  return (
    <span
      title="Active on the site right now"
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-emerald-500/35 bg-emerald-500/15 text-emerald-400 text-[10.5px] font-bold uppercase tracking-wide"
    >
      <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
      Online
    </span>
  );
}

const fmtDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      })
    : "—";

const fmtDateTime = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "Asia/Kolkata",
      })
    : "No visits recorded";

function formatDuration(startIso: string, endIso: string) {
  const mins = Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000);
  if (mins <= 0) return null;
  if (mins < 60) return `${mins}m active`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m active` : `${h}h active`;
}

function serializeFilters(f: FilterState): string {
  const params = new URLSearchParams();
  if (f.role !== "ALL") params.set("role", f.role);
  if (f.tier !== "ALL") params.set("tier", f.tier);
  if (f.onlineOnly) params.set("online", "1");
  if (f.sort !== "last_active") params.set("sort", f.sort);
  if (f.query) params.set("q", f.query);
  return params.toString();
}

export function UsersActivityClient({
  stats: initialStats,
  roleCounts: initialRoleCounts,
  users: initialUsers,
  totalMatched: initialTotalMatched,
  role,
  tier,
  onlineOnly,
  sort,
  query,
}: UsersActivityClientProps) {
  const [filters, setFilters] = useState<FilterState>({
    role,
    tier,
    onlineOnly,
    sort,
    query,
  });
  const [searchInput, setSearchInput] = useState(query);
  const [data, setData] = useState<UsersActivityPayload>({
    stats: initialStats,
    roleCounts: initialRoleCounts,
    users: initialUsers,
    totalMatched: initialTotalMatched,
  });
  const [filtering, setFiltering] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filterError, setFilterError] = useState<string | null>(null);

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [history, setHistory] = useState<VisitHistoryResponse | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [liveBundle, setLiveBundle] = useState<SuperAdminSealedBundle | null>(null);
  const [liveOnlineIds, setLiveOnlineIds] = useState<string[] | null>(null);
  const [liveTotalUsers, setLiveTotalUsers] = useState<number | null>(null);

  const modalAbortRef = useRef<AbortController | null>(null);
  const fetchAbortRef = useRef<AbortController | null>(null);

  const fetchActivity = useCallback(async (targetFilters: FilterState, { background = false } = {}) => {
    fetchAbortRef.current?.abort();
    const controller = new AbortController();
    fetchAbortRef.current = controller;

    if (background) {
      setRefreshing(true);
    } else {
      setFiltering(true);
      setFilterError(null);
    }

    try {
      const qs = serializeFilters(targetFilters);
      const res = await fetch(`/api/superadmin/users/activity${qs ? `?${qs}` : ""}`, {
        signal: controller.signal,
        cache: "no-store",
      });
      if (!res.ok) {
        if (!background) setFilterError("Could not update filters. Please try again.");
        return;
      }
      const next = (await res.json()) as UsersActivityPayload;
      setData({
        stats: next.stats,
        roleCounts: next.roleCounts,
        users: next.users,
        totalMatched: next.totalMatched,
      });
      setFilterError(null);
    } catch (err) {
      if ((err as Error).name !== "AbortError" && !background) {
        setFilterError("Could not update filters. Check your connection and try again.");
      }
    } finally {
      if (fetchAbortRef.current === controller) {
        setFiltering(false);
        setRefreshing(false);
      }
    }
  }, []);

  const applyFilters = useCallback(
    (overrides: Partial<FilterState>) => {
      const next: FilterState = { ...filters, ...overrides };
      setFilters(next);
      const qs = serializeFilters(next);
      const nextUrl = qs ? `/superadmin/users?${qs}` : "/superadmin/users";
      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", nextUrl);
      }
      void fetchActivity(next, { background: false });
    },
    [filters, fetchActivity]
  );

  const refreshLive = useCallback(async () => {
    if (document.visibilityState === "hidden") return;
    await fetchActivity(filters, { background: true });
  }, [filters, fetchActivity]);

  useEffect(() => {
    const interval = setInterval(() => {
      void refreshLive();
    }, LIVE_POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void refreshLive();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refreshLive]);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_NEON_REALTIME_URL) return;
    let active = true;
    fetchSuperAdminSealedBundle()
      .then((b) => {
        if (active) setLiveBundle(b);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handlePresenceChange = useCallback(
    (onlineIds: string[]) => {
      setLiveOnlineIds(onlineIds);
      void refreshLive();
    },
    [refreshLive]
  );

  const handleUserCountChange = useCallback(
    (total: number) => {
      setLiveTotalUsers(total);
      void refreshLive();
    },
    [refreshLive]
  );

  const openHistory = (userId: string) => {
    modalAbortRef.current?.abort();
    const controller = new AbortController();
    modalAbortRef.current = controller;

    setSelectedUserId(userId);
    setHistoryLoading(true);
    setHistoryError(null);
    setHistory(null);

    fetch(`/api/superadmin/users/${encodeURIComponent(userId)}/visits`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          const payload = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(payload.error || "Failed to load visit history");
        }
        return res.json() as Promise<VisitHistoryResponse>;
      })
      .then((payload) => {
        setHistory(payload);
        setHistoryLoading(false);
      })
      .catch((err) => {
        if ((err as Error).name !== "AbortError") {
          setHistoryError((err as Error).message || "Could not load visit history");
          setHistoryLoading(false);
        }
      });
  };

  const closeHistory = () => {
    modalAbortRef.current?.abort();
    setSelectedUserId(null);
  };

  useEffect(() => {
    return () => {
      modalAbortRef.current?.abort();
      fetchAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!selectedUserId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeHistory();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedUserId]);

  const liveOnlineSet = useMemo(
    () => (liveOnlineIds ? new Set(liveOnlineIds) : null),
    [liveOnlineIds]
  );

  const stats = {
    ...data.stats,
    ...(liveOnlineIds ? { activeNowUsers: liveOnlineIds.length } : {}),
    ...(liveTotalUsers !== null ? { totalUsers: liveTotalUsers } : {}),
  };
  const roleCounts = data.roleCounts;
  const users = liveOnlineSet
    ? data.users.map((u) => ({ ...u, isOnline: liveOnlineSet.has(u.id) }))
    : data.users;
  const totalMatched = data.totalMatched;

  const roleTotal = (r: RoleFilter) =>
    r === "ALL" ? stats.totalUsers : roleCounts[r as keyof typeof roleCounts] ?? 0;

  return (
    <div className="space-y-6">
      {liveBundle && process.env.NEXT_PUBLIC_NEON_REALTIME_URL && (
        <RealtimeProvider client={getSuperAdminRealtimeClient()}>
          <LivePresenceWatcher
            bundle={liveBundle}
            onPresenceChange={handlePresenceChange}
            onUserCountChange={handleUserCountChange}
          />
        </RealtimeProvider>
      )}
      {/* Header + Search */}
      <header className="flex flex-col sm:flex-row sm:items-end gap-4 justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-anton text-[34px] uppercase tracking-wide leading-none">
              Users &amp; Activity
            </h1>
            <button
              type="button"
              onClick={() => void refreshLive()}
              title="Refresh live activity"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-[11.5px] font-semibold cursor-pointer hover:bg-emerald-500/15"
            >
              <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live
              <RefreshCw className={`w-3 h-3 ${refreshing || filtering ? "animate-spin" : ""}`} aria-hidden />
            </button>
          </div>
          <p className="text-sa-fg/50 text-[14px] mt-2">
            Real-time presence (instant on tab close/logout) &amp; 30-day visit frequency.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyFilters({ query: searchInput.trim() });
          }}
          className="flex flex-wrap sm:flex-nowrap gap-2"
        >
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-sa-fg/35 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden />
            <input
              name="q"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name or email…"
              aria-label="Search users"
              className="w-full pl-9 pr-8 py-2.5 rounded-xl bg-sa-input border border-sa-fg/10 text-[14px] placeholder:text-sa-fg/30 outline-none focus:border-[var(--color-lime)]"
            />
            {(searchInput || filters.query) && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchInput("");
                  if (filters.query) applyFilters({ query: "" });
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-sa-fg/45 hover:text-sa-fg cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl border border-sa-fg/15 text-[13.5px] font-semibold hover:bg-sa-fg/5 cursor-pointer"
          >
            Search
          </button>
        </form>
      </header>

      {/* Dashboard Stats Cards */}
      <section aria-label="User activity overview" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {(
          [
            {
              key: "ACTIVE_NOW",
              nextFilters: filters.onlineOnly ? { onlineOnly: false } : { onlineOnly: true, tier: "ALL" as ActivityFilter },
              isSelected: filters.onlineOnly,
              label: "Active Now",
              value: stats.activeNowUsers,
              sub: "Live on website right now",
              accent: "text-emerald-400",
              pulse: true,
            },
            {
              key: "ALL",
              nextFilters: { role: "ALL" as RoleFilter, tier: "ALL" as ActivityFilter, onlineOnly: false },
              isSelected: !filters.onlineOnly && filters.tier === "ALL" && filters.role === "ALL",
              label: "Total Users",
              value: stats.totalUsers,
              sub: "All registered accounts",
              accent: "text-sa-fg",
              pulse: false,
            },
            {
              key: "FREQUENT",
              nextFilters: {
                tier: (!filters.onlineOnly && filters.tier === "FREQUENT" ? "ALL" : "FREQUENT") as ActivityFilter,
                onlineOnly: false,
              },
              isSelected: !filters.onlineOnly && filters.tier === "FREQUENT",
              label: "Frequent",
              value: stats.frequentUsers,
              sub: "5+ active days (30d)",
              accent: "text-emerald-400",
              pulse: false,
            },
            {
              key: "OCCASIONAL",
              nextFilters: {
                tier: (!filters.onlineOnly && filters.tier === "OCCASIONAL" ? "ALL" : "OCCASIONAL") as ActivityFilter,
                onlineOnly: false,
              },
              isSelected: !filters.onlineOnly && filters.tier === "OCCASIONAL",
              label: "Occasional",
              value: stats.occasionalUsers,
              sub: "2–4 active days (30d)",
              accent: "text-amber-300",
              pulse: false,
            },
            {
              key: "RARE",
              nextFilters: {
                tier: (!filters.onlineOnly && filters.tier === "RARE" ? "ALL" : "RARE") as ActivityFilter,
                onlineOnly: false,
              },
              isSelected: !filters.onlineOnly && filters.tier === "RARE",
              label: "Rare",
              value: stats.rareUsers,
              sub: "0–1 active days (30d)",
              accent: "text-sa-fg/70",
              pulse: false,
            },
          ]
        ).map((card) => (
          <button
            key={card.key}
            type="button"
            aria-pressed={card.isSelected}
            onClick={() => applyFilters(card.nextFilters)}
            className={`w-full text-left rounded-2xl border p-4 sm:p-5 transition cursor-pointer last:col-span-2 sm:last:col-span-1 ${
              card.isSelected
                ? "border-[var(--color-lime)] bg-[var(--color-lime)]/[0.06]"
                : "border-sa-fg/10 bg-gradient-to-b from-sa-fg/[0.04] to-transparent hover:border-sa-fg/25"
            }`}
          >
            <p className="text-[13px] font-medium text-sa-fg/60 flex items-center gap-1.5">
              {card.pulse && <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />}
              {card.label}
            </p>
            <p className={`font-anton text-[36px] sm:text-[40px] leading-none mt-2.5 tabular-nums ${card.accent}`}>
              {card.value.toLocaleString("en-IN")}
            </p>
            <p className="text-[12px] text-sa-fg/45 mt-2">{card.sub}</p>
          </button>
        ))}
      </section>

      {/* Role + Activity Tier Filters + Sort */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div role="group" aria-label="Filter users by role" className="flex gap-2 overflow-x-auto pb-1">
            {ROLE_TABS.map(({ key, label }) => {
              const active = filters.role === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => applyFilters({ role: key })}
                  className={`px-4 py-2 rounded-full text-[13px] font-semibold whitespace-nowrap border transition cursor-pointer ${
                    active
                      ? "bg-[var(--color-lime)] border-transparent text-white"
                      : "border-sa-fg/15 text-sa-fg/60 hover:text-sa-fg hover:bg-sa-fg/5"
                  }`}
                >
                  {label} <span className="opacity-70">({roleTotal(key)})</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="activity-sort" className="text-[12.5px] text-sa-fg/50">
              Sort by
            </label>
            <select
              id="activity-sort"
              value={filters.sort}
              onChange={(e) => applyFilters({ sort: e.target.value as ActivitySort })}
              className="px-3.5 py-2 rounded-xl bg-sa-input border border-sa-fg/15 text-[13px] font-semibold text-sa-fg outline-none focus:border-[var(--color-lime)] cursor-pointer"
            >
              <option value="last_active">Last active</option>
              <option value="most_visits">Most total visits</option>
              <option value="active_days">Most active days (30d)</option>
              <option value="newest">Newest joined</option>
              <option value="oldest">Oldest joined</option>
            </select>
          </div>
        </div>

        <div role="group" aria-label="Filter users by activity tier" className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            aria-pressed={filters.onlineOnly}
            onClick={() =>
              applyFilters(
                filters.onlineOnly ? { onlineOnly: false } : { onlineOnly: true, tier: "ALL" }
              )
            }
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap border transition cursor-pointer ${
              filters.onlineOnly
                ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                : "border-sa-fg/10 text-sa-fg/55 hover:text-sa-fg hover:bg-sa-fg/5"
            }`}
          >
            <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Active now ({stats.activeNowUsers})
          </button>

          {TIER_TABS.map(({ key, label, hint }) => {
            const active = !filters.onlineOnly && filters.tier === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                title={hint}
                onClick={() => applyFilters({ tier: key, onlineOnly: false })}
                className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap border transition cursor-pointer ${
                  active
                    ? "bg-sa-fg/15 border-sa-fg/30 text-sa-fg"
                    : "border-sa-fg/10 text-sa-fg/55 hover:text-sa-fg hover:bg-sa-fg/5"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {filterError && (
        <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-[13px] text-red-400">
          {filterError}
        </p>
      )}

      {/* Users Activity Table / List */}
      {users.length === 0 && !filtering ? (
        <p className="rounded-2xl border border-dashed border-sa-fg/15 p-10 text-center text-sa-fg/50">
          {filters.onlineOnly
            ? "No users are active on the website right now."
            : "No users match the selected filters."}
        </p>
      ) : (
        <div className={`rounded-2xl border border-sa-fg/10 bg-sa-card/60 overflow-hidden transition-opacity ${filtering ? "opacity-60" : ""}`}>
          {/* Desktop Table Header (xl+ where sidebar + 6 columns fit comfortably) */}
          <div className="hidden xl:grid xl:grid-cols-[minmax(260px,2.2fr)_116px_104px_112px_150px_118px] gap-4 px-5 py-3 border-b border-sa-fg/10 text-[11.5px] font-bold uppercase tracking-wider text-sa-fg/45">
            <span>User</span>
            <span>Activity</span>
            <span>Visits</span>
            <span>Active Days</span>
            <span>Last Active</span>
            <span className="text-right">History</span>
          </div>

          <ul className="divide-y divide-sa-fg/10">
            {users.map((u) => (
              <li
                key={u.id}
                className="px-4 sm:px-5 py-4 hover:bg-sa-fg/[0.02] transition-colors flex flex-col xl:grid xl:grid-cols-[minmax(260px,2.2fr)_116px_104px_112px_150px_118px] gap-3.5 xl:gap-4 xl:items-center"
              >
                {/* User Identity */}
                <div className="min-w-0 flex items-start sm:items-center justify-between gap-3">
                  <div className="min-w-0 flex items-center gap-3 flex-1">
                    <span className="shrink-0">
                      <Monogram name={u.name} size={40} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold flex items-center gap-2 flex-wrap">
                        <span className="truncate">{u.name}</span>
                        <StatusBadge value={u.role} />
                        {u.isOnline && <OnlineBadge />}
                      </p>
                      <p className="text-[13px] text-sa-fg/60 truncate">{u.email}</p>
                      <p className="text-[11.5px] text-sa-fg/45 mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span>{u.provider === "google" ? "Google" : "Email & password"}</span>
                        <span aria-hidden>·</span>
                        <span>{u.emailVerified ? "verified" : "not verified"}</span>
                        <span aria-hidden>·</span>
                        <span className="whitespace-nowrap">Joined {fmtDate(u.createdAt)}</span>
                      </p>
                    </div>
                  </div>
                  <div className="xl:hidden shrink-0">
                    <ActivityBadge tier={u.tier} />
                  </div>
                </div>

                {/* Activity Tier (Desktop table cell) */}
                <div className="hidden xl:block">
                  <ActivityBadge tier={u.tier} />
                </div>

                {/* Mobile/Tablet grouped metrics strip (< xl) */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-xl bg-sa-fg/[0.03] border border-sa-fg/10 p-3 xl:contents">
                  {/* Visits (Total + 30d) */}
                  <div className="text-[13px]">
                    <span className="xl:hidden block text-[10.5px] font-bold uppercase tracking-wider text-sa-fg/40 mb-0.5">
                      Visits
                    </span>
                    <p className="font-semibold tabular-nums">
                      {u.totalVisits} {u.totalVisits === 1 ? "visit" : "visits"}
                    </p>
                    <p className="text-[12px] text-sa-fg/45 tabular-nums">
                      {u.visitsLast30d} in last 30d
                    </p>
                  </div>

                  {/* Active Days (30d + Total) */}
                  <div className="text-[13px]">
                    <span className="xl:hidden block text-[10.5px] font-bold uppercase tracking-wider text-sa-fg/40 mb-0.5">
                      Active Days
                    </span>
                    <p className="font-semibold tabular-nums">
                      {u.activeDays30d} {u.activeDays30d === 1 ? "day" : "days"} (30d)
                    </p>
                    <p className="text-[12px] text-sa-fg/45 tabular-nums">
                      {u.totalActiveDays} all-time
                    </p>
                  </div>

                  {/* Last Active & First Visit */}
                  <div className="text-[12.5px] col-span-2 sm:col-span-1">
                    <span className="xl:hidden block text-[10.5px] font-bold uppercase tracking-wider text-sa-fg/40 mb-0.5">
                      Last Active
                    </span>
                    <p className="text-sa-fg/85 font-medium">{fmtDateTime(u.lastVisitAt)}</p>
                    <p className="text-[11.5px] text-sa-fg/40">
                      First: {fmtDate(u.firstVisitAt)}
                    </p>
                  </div>
                </div>

                {/* Visit History Trigger */}
                <div className="xl:text-right">
                  <button
                    type="button"
                    onClick={() => openHistory(u.id)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-sa-fg/15 text-[12.5px] font-semibold text-sa-fg/85 hover:text-sa-fg hover:bg-sa-fg/5 cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" aria-hidden />
                    Visit history
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {totalMatched > users.length && (
        <p className="text-center text-[12.5px] text-sa-fg/45">
          Showing {users.length} of {totalMatched} matching users. Use search or filters to narrow results.
        </p>
      )}

      {/* Visit History Modal */}
      {selectedUserId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="User visit history"
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeHistory}
        >
          <div
            className="w-full max-w-2xl max-h-[86vh] overflow-y-auto rounded-2xl border border-sa-fg/15 bg-sa-bg text-sa-fg p-5 sm:p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-sa-fg/10 pb-4">
              <div className="flex items-center gap-3 min-w-0">
                <Activity className="w-5 h-5 text-[var(--color-lime)] shrink-0" aria-hidden />
                <div className="min-w-0">
                  <h2 className="font-semibold text-[18px] truncate">
                    {history?.user.name || "User Visit History"}
                  </h2>
                  {history?.user.email && (
                    <p className="text-[13px] text-sa-fg/55 truncate">{history.user.email}</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={closeHistory}
                aria-label="Close visit history"
                className="p-1.5 rounded-lg border border-sa-fg/15 text-sa-fg/70 hover:text-sa-fg hover:bg-sa-fg/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {historyLoading ? (
              <div className="py-12 flex items-center justify-center gap-2 text-sa-fg/55 text-[14px]">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading visit history…
              </div>
            ) : historyError ? (
              <p className="p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-[13.5px]">
                {historyError}
              </p>
            ) : history ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge value={history.user.role} />
                  <ActivityBadge tier={history.user.tier} />
                  {history.user.isOnline && <OnlineBadge />}
                  <span className="text-[12.5px] text-sa-fg/50">
                    Joined {fmtDate(history.user.createdAt)}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    { label: "Total Visits", value: history.user.totalVisits },
                    { label: "Visits (Last 30d)", value: history.user.visitsLast30d },
                    { label: "Active Days (30d)", value: history.user.activeDays30d },
                    { label: "Total Active Days", value: history.user.totalActiveDays },
                    { label: "First Visit", value: fmtDate(history.user.firstVisitAt) },
                    { label: "Last Active", value: fmtDateTime(history.user.lastVisitAt) },
                  ].map((m) => (
                    <div key={m.label} className="rounded-xl border border-sa-fg/10 bg-sa-card/60 p-3.5">
                      <p className="text-[11.5px] text-sa-fg/50">{m.label}</p>
                      <p className="text-[15px] font-semibold mt-1 tabular-nums">{m.value}</p>
                    </div>
                  ))}
                </div>

                <div>
                  <h3 className="text-[13px] font-bold uppercase tracking-wider text-sa-fg/55 mb-2.5">
                    Recent Visits (Latest {history.visits.length})
                  </h3>
                  {history.visits.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-sa-fg/15 p-6 text-center text-[13.5px] text-sa-fg/50">
                      No recorded visits yet for this account.
                    </p>
                  ) : (
                    <ul className="rounded-xl border border-sa-fg/10 divide-y divide-sa-fg/10 overflow-hidden">
                      {history.visits.map((v) => {
                        const dur = formatDuration(v.visitedAt, v.lastSeenAt);
                        return (
                          <li key={v.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[13px]">
                            <div className="min-w-0">
                              <p className="font-medium flex items-center gap-2">
                                <Clock className="w-3.5 h-3.5 text-sa-fg/45 shrink-0" aria-hidden />
                                {fmtDateTime(v.visitedAt)}
                              </p>
                              <p className="text-[12px] text-sa-fg/45 mt-0.5 truncate">
                                {v.path ? `Landing: ${v.path}` : "Session entry"}
                                {dur ? ` · ${dur}` : ""}
                              </p>
                            </div>
                            <span className="px-2 py-0.5 rounded-md border border-sa-fg/15 text-[11px] font-semibold uppercase text-sa-fg/60">
                              {v.source === "login" ? "Login" : "Session"}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

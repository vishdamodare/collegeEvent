"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  BarChart3,
  Bookmark,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogIn,
  MousePointerClick,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { Monogram, StatusBadge } from "@/components/superadmin/Controls";
import type {
  OrganizationCredentialRow,
  OrganizationCredentialsDashboardData,
} from "@/lib/organizer-credentials";

type SortMode =
  | "most_clicks"
  | "most_registrations"
  | "most_logins"
  | "unique_people"
  | "most_events"
  | "most_saves"
  | "newest"
  | "name";

type FilterMode = "ALL" | "WITH_CREDS" | "EXTERNAL" | "LOGGED_IN" | "ONLINE" | "APPROVED" | "PENDING";

function formatIstDate(iso: string | null) {
  if (!iso) return "Never";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function generateClientPassword(hint: string) {
  const clean = hint.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 6) || "org";
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$";
  let suffix = "";
  const arr = new Uint8Array(10);
  crypto.getRandomValues(arr);
  for (let i = 0; i < arr.length; i++) {
    suffix += chars[arr[i] % chars.length];
  }
  return `CE@${clean}-${suffix}`;
}

export function CredentialsClient({
  initialData,
}: {
  initialData: OrganizationCredentialsDashboardData;
}) {
  const [data, setData] = useState<OrganizationCredentialsDashboardData>(initialData);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortMode>("most_clicks");
  const [filter, setFilter] = useState<FilterMode>("ALL");
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [loggingInId, setLoggingInId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Add organization drawer/form
  const [showAddForm, setShowAddForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newOrg, setNewOrg] = useState({
    college: "",
    name: "",
    department: "Student Council / Events",
    position: "Organizer",
    email: "",
    password: "",
    website: "",
    address: "",
  });

  // Set/Reset password modal
  const [editingOrg, setEditingOrg] = useState<OrganizationCredentialRow | null>(null);
  const [editEmail, setEditEmail] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  // Detailed analytics drawer/modal
  const [detailOrg, setDetailOrg] = useState<OrganizationCredentialRow | null>(null);

  const copyText = async (text: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success(`${label} copied`);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1600);
    } catch {
      toast.error("Failed to copy to clipboard");
    }
  };

  const refreshData = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/superadmin/credentials", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to refresh");
      const fresh = (await res.json()) as OrganizationCredentialsDashboardData;
      setData(fresh);
      if (detailOrg) {
        const updatedDetail = fresh.organizations.find((o) => o.userId === detailOrg.userId) ?? null;
        setDetailOrg(updatedDetail);
      }
      toast.success("Credentials & analytics refreshed");
    } catch {
      toast.error("Could not refresh organization data");
    } finally {
      setRefreshing(false);
    }
  };

  const handleLoginAsOrg = async (org: OrganizationCredentialRow) => {
    setLoggingInId(org.userId);
    try {
      const res = await fetch("/api/superadmin/credentials/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: org.userId }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; redirectTo?: string };
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Failed to log in as organization");
        return;
      }
      toast.success(`Logged in as ${org.college}. Opening Organizer Console...`);
      window.location.assign(json.redirectTo || "/admin");
    } catch {
      toast.error("Network error while signing in as organization");
    } finally {
      setLoggingInId(null);
    }
  };

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/superadmin/credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          ...newOrg,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        created?: { userId: string; email: string; password: string };
        data?: OrganizationCredentialsDashboardData;
      };
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Failed to create organization");
        return;
      }
      if (json.data) setData(json.data);
      if (json.created) {
        setRevealedIds((prev) => ({ ...prev, [json.created!.userId]: true }));
        toast.success(`Organization added & credentials saved for ${json.created.email}`);
      }
      setNewOrg({
        college: "",
        name: "",
        department: "Student Council / Events",
        position: "Organizer",
        email: "",
        password: "",
        website: "",
        address: "",
      });
      setShowAddForm(false);
    } catch {
      toast.error("Failed to add organization");
    } finally {
      setCreating(false);
    }
  };

  const openPasswordModal = (org: OrganizationCredentialRow) => {
    setEditingOrg(org);
    setEditEmail(org.loginEmail);
    setEditPassword(org.password || generateClientPassword(org.college));
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrg) return;
    setSavingPassword(true);
    try {
      const res = await fetch("/api/superadmin/credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set_password",
          userId: editingOrg.userId,
          loginEmail: editEmail,
          password: editPassword,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        data?: OrganizationCredentialsDashboardData;
      };
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Failed to save password");
        return;
      }
      if (json.data) setData(json.data);
      setRevealedIds((prev) => ({ ...prev, [editingOrg.userId]: true }));
      toast.success(`Credentials updated for ${editEmail}`);
      setEditingOrg(null);
    } catch {
      toast.error("Error updating credentials");
    } finally {
      setSavingPassword(false);
    }
  };

  const filteredOrgs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = data.organizations.filter((o) => {
      if (filter === "WITH_CREDS" && !o.hasStoredPassword) return false;
      if (filter === "EXTERNAL" && o.hasStoredPassword) return false;
      if (filter === "LOGGED_IN" && o.orgLoginCount === 0) return false;
      if (filter === "ONLINE" && !o.isOnlineNow) return false;
      if (filter === "APPROVED" && o.verificationStatus !== "APPROVED") return false;
      if (filter === "PENDING" && o.verificationStatus !== "PENDING") return false;

      if (!q) return true;
      return (
        o.college.toLowerCase().includes(q) ||
        o.name.toLowerCase().includes(q) ||
        o.loginEmail.toLowerCase().includes(q) ||
        o.department.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      switch (sort) {
        case "most_clicks":
          return b.totalClicks - a.totalClicks || b.registerClicks - a.registerClicks || b.eventsCount - a.eventsCount;
        case "most_registrations":
          return b.totalRegistrations - a.totalRegistrations || b.onSiteRegistrations - a.onSiteRegistrations;
        case "most_logins":
          return b.orgLoginCount - a.orgLoginCount || (b.lastVisitAt ?? "").localeCompare(a.lastVisitAt ?? "");
        case "unique_people":
          return b.uniqueClickPeople - a.uniqueClickPeople || b.totalClicks - a.totalClicks;
        case "most_events":
          return b.eventsCount - a.eventsCount || b.totalClicks - a.totalClicks;
        case "most_saves":
          return b.totalSaves - a.totalSaves || b.totalClicks - a.totalClicks;
        case "newest":
          return b.createdAt.localeCompare(a.createdAt);
        case "name":
          return a.college.localeCompare(b.college);
      }
    });

    return list;
  }, [data.organizations, filter, search, sort]);

  const topClicksLeaderboard = useMemo(
    () =>
      [...data.organizations]
        .sort((a, b) => b.totalClicks - a.totalClicks || b.uniqueClickPeople - a.uniqueClickPeople)
        .slice(0, 3),
    [data.organizations]
  );

  const topRegsLeaderboard = useMemo(
    () =>
      [...data.organizations]
        .sort((a, b) => b.totalRegistrations - a.totalRegistrations || b.onSiteRegistrations - a.onSiteRegistrations)
        .slice(0, 3),
    [data.organizations]
  );

  const topLoginsLeaderboard = useMemo(
    () =>
      [...data.organizations]
        .sort((a, b) => b.orgLoginCount - a.orgLoginCount || (b.lastVisitAt ?? "").localeCompare(a.lastVisitAt ?? ""))
        .slice(0, 3),
    [data.organizations]
  );

  const { summary } = data;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <KeyRound className="size-6 text-[var(--color-lime)]" />
            <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight text-sa-fg">
              Organization Credentials &amp; Analytics
            </h1>
          </div>
          <p className="text-[13.5px] text-sa-fg/55 mt-1">
            Encrypted IDs &amp; passwords for every organization, 1-click Super Admin login into{" "}
            <code className="text-sa-fg/80">/admin</code>, and live engagement rankings across clicks, registrations &amp; logins.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={refreshData}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-sa-surface border border-sa-fg/10 text-[13px] font-semibold text-sa-fg/80 hover:text-sa-fg hover:border-sa-fg/25 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setShowAddForm((v) => !v);
              if (!showAddForm && !newOrg.password) {
                setNewOrg((prev) => ({
                  ...prev,
                  password: generateClientPassword(prev.college || "org"),
                }));
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--color-lime)] text-black text-[13px] font-bold hover:brightness-95 transition-all"
          >
            {showAddForm ? <X className="size-4" /> : <Plus className="size-4" />}
            {showAddForm ? "Close Form" : "Add Organization & Credentials"}
          </button>
        </div>
      </div>

      {/* Add Organization Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateOrg}
          className="rounded-[24px] bg-sa-surface border border-[var(--color-lime)]/35 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[16px] font-bold text-sa-fg">Add New Organization &amp; Store Credentials</h2>
              <p className="text-[12.5px] text-sa-fg/55">
                Automatically registers the college, approves the organizer account, and stores encrypted ID &amp; password here.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-[11.5px] font-semibold uppercase tracking-wider text-sa-fg/55 mb-1">
                Organization / College Name *
              </label>
              <input
                required
                value={newOrg.college}
                onChange={(e) => setNewOrg({ ...newOrg, college: e.target.value })}
                placeholder="e.g. TechFest IIT Bombay"
                className="w-full h-10 px-3 rounded-xl bg-sa-bg border border-sa-fg/12 text-[13.5px] text-sa-fg placeholder:text-sa-fg/35 focus:outline-none focus:border-[var(--color-lime)]"
              />
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold uppercase tracking-wider text-sa-fg/55 mb-1">
                Login ID (Email) *
              </label>
              <input
                required
                type="email"
                value={newOrg.email}
                onChange={(e) => setNewOrg({ ...newOrg, email: e.target.value })}
                placeholder="org@collegeevent.in"
                className="w-full h-10 px-3 rounded-xl bg-sa-bg border border-sa-fg/12 text-[13.5px] text-sa-fg placeholder:text-sa-fg/35 focus:outline-none focus:border-[var(--color-lime)]"
              />
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold uppercase tracking-wider text-sa-fg/55 mb-1">
                Password * (min 8 chars)
              </label>
              <div className="flex gap-2">
                <input
                  required
                  minLength={8}
                  value={newOrg.password}
                  onChange={(e) => setNewOrg({ ...newOrg, password: e.target.value })}
                  placeholder="Strong password"
                  className="flex-1 h-10 px-3 rounded-xl bg-sa-bg border border-sa-fg/12 text-[13.5px] font-mono text-sa-fg focus:outline-none focus:border-[var(--color-lime)]"
                />
                <button
                  type="button"
                  onClick={() =>
                    setNewOrg((prev) => ({
                      ...prev,
                      password: generateClientPassword(prev.college || prev.email || "org"),
                    }))
                  }
                  title="Generate strong password"
                  className="px-3 h-10 rounded-xl bg-sa-fg/8 border border-sa-fg/10 text-[12px] font-semibold text-sa-fg hover:bg-sa-fg/15"
                >
                  <Sparkles className="size-4" />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold uppercase tracking-wider text-sa-fg/55 mb-1">
                Organizer / Contact Name
              </label>
              <input
                value={newOrg.name}
                onChange={(e) => setNewOrg({ ...newOrg, name: e.target.value })}
                placeholder="Defaults to <Org> Organizer"
                className="w-full h-10 px-3 rounded-xl bg-sa-bg border border-sa-fg/12 text-[13.5px] text-sa-fg placeholder:text-sa-fg/35 focus:outline-none focus:border-[var(--color-lime)]"
              />
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold uppercase tracking-wider text-sa-fg/55 mb-1">
                Department *
              </label>
              <input
                required
                value={newOrg.department}
                onChange={(e) => setNewOrg({ ...newOrg, department: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-sa-bg border border-sa-fg/12 text-[13.5px] text-sa-fg focus:outline-none focus:border-[var(--color-lime)]"
              />
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold uppercase tracking-wider text-sa-fg/55 mb-1">
                Position / Role *
              </label>
              <input
                required
                value={newOrg.position}
                onChange={(e) => setNewOrg({ ...newOrg, position: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-sa-bg border border-sa-fg/12 text-[13.5px] text-sa-fg focus:outline-none focus:border-[var(--color-lime)]"
              />
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold uppercase tracking-wider text-sa-fg/55 mb-1">
                Address (Optional)
              </label>
              <input
                value={newOrg.address}
                onChange={(e) => setNewOrg({ ...newOrg, address: e.target.value })}
                placeholder="Campus / City"
                className="w-full h-10 px-3 rounded-xl bg-sa-bg border border-sa-fg/12 text-[13.5px] text-sa-fg placeholder:text-sa-fg/35 focus:outline-none focus:border-[var(--color-lime)]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[11.5px] font-semibold uppercase tracking-wider text-sa-fg/55 mb-1">
                Website (Optional)
              </label>
              <input
                value={newOrg.website}
                onChange={(e) => setNewOrg({ ...newOrg, website: e.target.value })}
                placeholder="https://..."
                className="w-full h-10 px-3 rounded-xl bg-sa-bg border border-sa-fg/12 text-[13.5px] text-sa-fg placeholder:text-sa-fg/35 focus:outline-none focus:border-[var(--color-lime)]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl text-[13px] font-semibold text-sa-fg/65 hover:text-sa-fg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--color-lime)] text-black text-[13px] font-bold hover:brightness-95 disabled:opacity-50"
            >
              {creating && <Loader2 className="size-4 animate-spin" />}
              Create Organization &amp; Save Credentials
            </button>
          </div>
        </form>
      )}

      {/* Top KPI Highlight Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-[22px] bg-sa-surface border border-sa-fg/10 p-5">
          <div className="flex items-center justify-between text-sa-fg/55 text-[12px] font-semibold uppercase tracking-wider">
            <span>Organizations Vault</span>
            <KeyRound className="size-4 text-[var(--color-lime)]" />
          </div>
          <p className="text-[28px] font-bold text-sa-fg mt-2 leading-none">
            {summary.withCredentialsCount}
            <span className="text-[15px] font-medium text-sa-fg/45"> / {summary.totalOrganizations}</span>
          </p>
          <p className="text-[12px] text-sa-fg/55 mt-2">
            {summary.onlineNowCount} online now · {summary.loggedInAtLeastOnceCount} have signed in
          </p>
        </div>

        <div className="rounded-[22px] bg-sa-surface border border-sa-fg/10 p-5">
          <div className="flex items-center justify-between text-sa-fg/55 text-[12px] font-semibold uppercase tracking-wider">
            <span>Most Clicks Organization</span>
            <MousePointerClick className="size-4 text-[var(--color-lime)]" />
          </div>
          <p className="text-[17px] font-bold text-sa-fg mt-2 truncate" title={summary.topClicksOrg?.college}>
            {summary.topClicksOrg ? summary.topClicksOrg.college : "No clicks yet"}
          </p>
          <p className="text-[12.5px] text-[var(--color-lime)] font-semibold mt-1">
            {summary.topClicksOrg ? `${summary.topClicksOrg.value.toLocaleString()} clicks` : "0 clicks"}
            <span className="text-sa-fg/50 font-normal">
              {" "}· {summary.totalPlatformClicks.toLocaleString()} total ({summary.totalRegisterClicks} reg + {summary.totalEventPageClicks} view)
            </span>
          </p>
        </div>

        <div className="rounded-[22px] bg-sa-surface border border-sa-fg/10 p-5">
          <div className="flex items-center justify-between text-sa-fg/55 text-[12px] font-semibold uppercase tracking-wider">
            <span>Most Registrations Org</span>
            <UserCheck className="size-4 text-[var(--color-lime)]" />
          </div>
          <p className="text-[17px] font-bold text-sa-fg mt-2 truncate" title={summary.topRegistrationsOrg?.college}>
            {summary.topRegistrationsOrg ? summary.topRegistrationsOrg.college : "No registrations yet"}
          </p>
          <p className="text-[12.5px] text-[var(--color-lime)] font-semibold mt-1">
            {summary.topRegistrationsOrg ? `${summary.topRegistrationsOrg.value.toLocaleString()} registrations` : "0 registrations"}
            <span className="text-sa-fg/50 font-normal">
              {" "}· {summary.totalPlatformRegistrations.toLocaleString()} platform total
            </span>
          </p>
        </div>

        <div className="rounded-[22px] bg-sa-surface border border-sa-fg/10 p-5">
          <div className="flex items-center justify-between text-sa-fg/55 text-[12px] font-semibold uppercase tracking-wider">
            <span>Most Logins / Visits</span>
            <LogIn className="size-4 text-[var(--color-lime)]" />
          </div>
          <p className="text-[17px] font-bold text-sa-fg mt-2 truncate" title={summary.topLoginsOrg?.college}>
            {summary.topLoginsOrg ? summary.topLoginsOrg.college : "No org logins yet"}
          </p>
          <p className="text-[12.5px] text-[var(--color-lime)] font-semibold mt-1">
            {summary.topLoginsOrg ? `${summary.topLoginsOrg.value.toLocaleString()} logins` : "0 logins"}
            <span className="text-sa-fg/50 font-normal">
              {" "}· {summary.totalPlatformLogins.toLocaleString()} total org visits
            </span>
          </p>
        </div>
      </div>

      {/* Top 3 Leaderboard Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-[22px] bg-sa-surface border border-sa-fg/10 p-4">
          <div className="flex items-center gap-2 text-[12.5px] font-bold text-sa-fg mb-3">
            <Trophy className="size-4 text-amber-400" />
            Top Clicks Leaderboard
          </div>
          <div className="space-y-2">
            {topClicksLeaderboard.map((org, idx) => (
              <button
                key={org.userId}
                type="button"
                onClick={() => setDetailOrg(org)}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-sa-bg/70 hover:bg-sa-fg/[0.06] text-left transition-colors"
              >
                <div className="min-w-0 flex items-center gap-2.5">
                  <span className="text-[11px] font-bold w-5 h-5 rounded-full bg-sa-fg/10 flex items-center justify-center shrink-0">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-sa-fg truncate">{org.college}</p>
                    <p className="text-[11px] text-sa-fg/45 truncate">
                      {org.uniqueClickPeople} people · {org.registerClicks} reg clicks
                    </p>
                  </div>
                </div>
                <span className="text-[13px] font-bold text-[var(--color-lime)] shrink-0">
                  {org.totalClicks}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-[22px] bg-sa-surface border border-sa-fg/10 p-4">
          <div className="flex items-center gap-2 text-[12.5px] font-bold text-sa-fg mb-3">
            <UserCheck className="size-4 text-emerald-400" />
            Top Registrations Leaderboard
          </div>
          <div className="space-y-2">
            {topRegsLeaderboard.map((org, idx) => (
              <button
                key={org.userId}
                type="button"
                onClick={() => setDetailOrg(org)}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-sa-bg/70 hover:bg-sa-fg/[0.06] text-left transition-colors"
              >
                <div className="min-w-0 flex items-center gap-2.5">
                  <span className="text-[11px] font-bold w-5 h-5 rounded-full bg-sa-fg/10 flex items-center justify-center shrink-0">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-sa-fg truncate">{org.college}</p>
                    <p className="text-[11px] text-sa-fg/45 truncate">
                      {org.onSiteRegistrations} on-site · {org.registerClicks} external · {org.checkedInCount} checked-in
                    </p>
                  </div>
                </div>
                <span className="text-[13px] font-bold text-emerald-400 shrink-0">
                  {org.totalRegistrations}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-[22px] bg-sa-surface border border-sa-fg/10 p-4">
          <div className="flex items-center gap-2 text-[12.5px] font-bold text-sa-fg mb-3">
            <Users className="size-4 text-sky-400" />
            Most Active Organizer Logins
          </div>
          <div className="space-y-2">
            {topLoginsLeaderboard.map((org, idx) => (
              <button
                key={org.userId}
                type="button"
                onClick={() => setDetailOrg(org)}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-sa-bg/70 hover:bg-sa-fg/[0.06] text-left transition-colors"
              >
                <div className="min-w-0 flex items-center gap-2.5">
                  <span className="text-[11px] font-bold w-5 h-5 rounded-full bg-sa-fg/10 flex items-center justify-center shrink-0">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-sa-fg truncate">{org.college}</p>
                    <p className="text-[11px] text-sa-fg/45 truncate">
                      {org.isOnlineNow ? "Online now" : `Last: ${formatIstDate(org.lastVisitAt)}`}
                    </p>
                  </div>
                </div>
                <span className="text-[13px] font-bold text-sky-400 shrink-0">
                  {org.orgLoginCount}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Filters + Search + Sort */}
      <div className="rounded-[22px] bg-sa-surface border border-sa-fg/10 p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="size-4 text-sa-fg/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by college, organizer name, login email ID, or department..."
            className="w-full h-10 pl-10 pr-4 rounded-xl bg-sa-bg border border-sa-fg/12 text-[13.5px] text-sa-fg placeholder:text-sa-fg/35 focus:outline-none focus:border-[var(--color-lime)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as FilterMode)}
            aria-label="Filter organizations"
            className="h-10 px-3 rounded-xl bg-sa-bg border border-sa-fg/12 text-[13px] font-medium text-sa-fg focus:outline-none focus:border-[var(--color-lime)]"
          >
            <option value="ALL">All Organizations ({data.organizations.length})</option>
            <option value="WITH_CREDS">Saved Credentials ({summary.withCredentialsCount})</option>
            <option value="EXTERNAL">External / Google Only</option>
            <option value="LOGGED_IN">Has Logged In ({summary.loggedInAtLeastOnceCount})</option>
            <option value="ONLINE">Online Now ({summary.onlineNowCount})</option>
            <option value="APPROVED">Approved</option>
            <option value="PENDING">Pending Approval</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortMode)}
            aria-label="Sort organizations"
            className="h-10 px-3 rounded-xl bg-sa-bg border border-sa-fg/12 text-[13px] font-medium text-sa-fg focus:outline-none focus:border-[var(--color-lime)]"
          >
            <option value="most_clicks">Sort: Most Clicks</option>
            <option value="most_registrations">Sort: Most Registrations</option>
            <option value="most_logins">Sort: Most Logins / Visits</option>
            <option value="unique_people">Sort: Most Unique Clickers</option>
            <option value="most_events">Sort: Most Events</option>
            <option value="most_saves">Sort: Most Bookmarks / Saves</option>
            <option value="newest">Sort: Newest Added</option>
            <option value="name">Sort: Organization A–Z</option>
          </select>
        </div>
      </div>

      {/* Main Credentials & Analytics Table */}
      <div className="rounded-[24px] bg-sa-surface border border-sa-fg/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1060px]">
            <thead>
              <tr className="border-b border-sa-fg/10 text-[11px] font-bold uppercase tracking-wider text-sa-fg/45">
                <th className="py-3.5 px-4">Organization</th>
                <th className="py-3.5 px-4">Login ID (Email)</th>
                <th className="py-3.5 px-4">Password</th>
                <th className="py-3.5 px-4 text-right">Clicks &amp; People</th>
                <th className="py-3.5 px-4 text-right">Registrations</th>
                <th className="py-3.5 px-4 text-right">Logins / Visits</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sa-fg/8 text-[13px]">
              {filteredOrgs.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sa-fg/45">
                    No organizations match your current search or filter.
                  </td>
                </tr>
              )}
              {filteredOrgs.map((org) => {
                const revealed = !!revealedIds[org.userId];
                const isLoggingIn = loggingInId === org.userId;

                return (
                  <tr key={org.userId} className="hover:bg-sa-fg/[0.025] transition-colors align-top">
                    {/* Organization */}
                    <td className="py-4 px-4 max-w-[270px]">
                      <div className="flex items-start gap-3">
                        <div className="relative shrink-0">
                          <Monogram name={org.college} size={36} />
                          {org.isOnlineNow && (
                            <span
                              title="Online now"
                              className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full bg-emerald-400 ring-2 ring-sa-surface"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-sa-fg leading-snug line-clamp-2">{org.college}</p>
                          <p className="text-[11.5px] text-sa-fg/55 truncate mt-0.5">
                            {org.name} · {org.eventsCount} events ({org.publishedEventsCount} live)
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <StatusBadge value={org.verificationStatus} />
                            {org.authProviders.map((provider) => (
                              <span
                                key={provider}
                                className="px-2 py-0.5 rounded-full bg-sa-fg/7 text-[10.5px] font-semibold text-sa-fg/65"
                              >
                                {provider}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Login ID */}
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-1.5">
                        <code className="text-[12px] font-mono text-sa-fg/90 bg-sa-bg px-2.5 py-1 rounded-lg border border-sa-fg/10 select-all">
                          {org.loginEmail}
                        </code>
                        <button
                          type="button"
                          onClick={() => copyText(org.loginEmail, `email:${org.userId}`, "Login ID")}
                          title="Copy Login ID"
                          className="p-1.5 rounded-lg text-sa-fg/55 hover:text-sa-fg hover:bg-sa-fg/8 transition-colors"
                        >
                          {copiedKey === `email:${org.userId}` ? (
                            <Check className="size-3.5 text-[var(--color-lime)]" />
                          ) : (
                            <Copy className="size-3.5" />
                          )}
                        </button>
                      </div>
                    </td>

                    {/* Password */}
                    <td className="py-4 px-4">
                      {org.password ? (
                        <div className="flex items-center gap-1.5">
                          <code className="text-[12px] font-mono text-sa-fg/90 bg-sa-bg px-2.5 py-1 rounded-lg border border-sa-fg/10 min-w-[140px]">
                            {revealed ? org.password : "••••••••••••••"}
                          </code>
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedIds((prev) => ({ ...prev, [org.userId]: !prev[org.userId] }))
                            }
                            title={revealed ? "Hide password" : "Reveal password"}
                            className="p-1.5 rounded-lg text-sa-fg/55 hover:text-sa-fg hover:bg-sa-fg/8 transition-colors"
                          >
                            {revealed ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => copyText(org.password!, `pass:${org.userId}`, "Password")}
                            title="Copy Password"
                            className="p-1.5 rounded-lg text-sa-fg/55 hover:text-sa-fg hover:bg-sa-fg/8 transition-colors"
                          >
                            {copiedKey === `pass:${org.userId}` ? (
                              <Check className="size-3.5 text-[var(--color-lime)]" />
                            ) : (
                              <Copy className="size-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => openPasswordModal(org)}
                            className="px-2 py-1 rounded-lg text-[11px] font-semibold text-sa-fg/55 hover:text-sa-fg hover:bg-sa-fg/8"
                          >
                            Reset
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-[11.5px] text-sa-fg/45 italic">Google / External auth</span>
                          <button
                            type="button"
                            onClick={() => openPasswordModal(org)}
                            className="px-2.5 py-1 rounded-lg bg-sa-fg/8 hover:bg-sa-fg/15 text-[11.5px] font-semibold text-sa-fg"
                          >
                            Set Password
                          </button>
                        </div>
                      )}
                    </td>

                    {/* Clicks */}
                    <td className="py-4 px-4 text-right whitespace-nowrap">
                      <p className="text-[15px] font-bold text-sa-fg">{org.totalClicks.toLocaleString()}</p>
                      <p className="text-[11px] text-sa-fg/50 mt-0.5">
                        {org.registerClicks} reg · {org.eventPageClicks} view
                      </p>
                      <p className="text-[11px] text-[var(--color-lime)]/90 font-medium">
                        {org.uniqueClickPeople} unique {org.uniqueClickPeople === 1 ? "person" : "people"}
                      </p>
                    </td>

                    {/* Registrations */}
                    <td className="py-4 px-4 text-right whitespace-nowrap">
                      <p className="text-[15px] font-bold text-emerald-400">
                        {org.totalRegistrations.toLocaleString()}
                      </p>
                      <p className="text-[11px] text-sa-fg/50 mt-0.5">
                        {org.onSiteRegistrations} on-site · {org.checkedInCount} checked-in
                      </p>
                      <p className="text-[11px] text-sa-fg/45 inline-flex items-center gap-1 justify-end">
                        <Bookmark className="size-3" /> {org.totalSaves} saves
                      </p>
                    </td>

                    {/* Logins / Visits */}
                    <td className="py-4 px-4 text-right whitespace-nowrap">
                      <p className="text-[15px] font-bold text-sky-400">{org.orgLoginCount.toLocaleString()}</p>
                      <p className="text-[11px] text-sa-fg/50 mt-0.5">
                        {org.activeSessionsCount} active session{org.activeSessionsCount === 1 ? "" : "s"}
                      </p>
                      <p className="text-[11px] text-sa-fg/45">
                        {org.isOnlineNow ? (
                          <span className="text-emerald-400 font-semibold">Online now</span>
                        ) : (
                          formatIstDate(org.lastVisitAt)
                        )}
                      </p>
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => setDetailOrg(org)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sa-fg/7 hover:bg-sa-fg/14 text-[12px] font-semibold text-sa-fg transition-colors"
                        >
                          <BarChart3 className="size-3.5" />
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLoginAsOrg(org)}
                          disabled={isLoggingIn}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--color-lime)] text-black text-[12px] font-bold hover:brightness-95 transition-all disabled:opacity-50"
                        >
                          {isLoggingIn ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <LogIn className="size-3.5" />
                          )}
                          Log in
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Set / Reset Password Modal */}
      {editingOrg && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePassword}
            className="w-full max-w-md rounded-[24px] bg-sa-surface border border-sa-fg/15 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[17px] font-bold text-sa-fg">Set Organization Credentials</h3>
                <p className="text-[12.5px] text-sa-fg/55 mt-0.5">{editingOrg.college}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingOrg(null)}
                className="p-1.5 rounded-lg text-sa-fg/50 hover:text-sa-fg hover:bg-sa-fg/8"
              >
                <X className="size-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold uppercase tracking-wider text-sa-fg/55 mb-1">
                Login ID (Email)
              </label>
              <input
                required
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-sa-bg border border-sa-fg/15 text-[13.5px] font-mono text-sa-fg focus:outline-none focus:border-[var(--color-lime)]"
              />
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold uppercase tracking-wider text-sa-fg/55 mb-1">
                New Password (min 8 chars)
              </label>
              <div className="flex gap-2">
                <input
                  required
                  minLength={8}
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  className="flex-1 h-10 px-3 rounded-xl bg-sa-bg border border-sa-fg/15 text-[13.5px] font-mono text-sa-fg focus:outline-none focus:border-[var(--color-lime)]"
                />
                <button
                  type="button"
                  onClick={() => setEditPassword(generateClientPassword(editingOrg.college))}
                  title="Generate strong password"
                  className="px-3 h-10 rounded-xl bg-sa-fg/8 border border-sa-fg/10 text-[12px] font-semibold text-sa-fg hover:bg-sa-fg/15"
                >
                  Generate
                </button>
              </div>
              <p className="text-[11.5px] text-sa-fg/45 mt-1.5">
                Updates the organization&apos;s Better Auth credential password and encrypts it in this Super Admin vault.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditingOrg(null)}
                className="px-4 py-2 rounded-xl text-[13px] font-semibold text-sa-fg/65 hover:text-sa-fg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingPassword}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-lime)] text-black text-[13px] font-bold hover:brightness-95 disabled:opacity-50"
              >
                {savingPassword && <Loader2 className="size-4 animate-spin" />}
                Save Credentials
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Detailed Organization Analytics Drawer / Modal */}
      {detailOrg && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-[24px] bg-sa-surface border border-sa-fg/15 p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="text-[20px] font-bold text-sa-fg">{detailOrg.college}</h3>
                  <StatusBadge value={detailOrg.verificationStatus} />
                </div>
                <p className="text-[13px] text-sa-fg/60 mt-1">
                  {detailOrg.name} · {detailOrg.department} · {detailOrg.position}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleLoginAsOrg(detailOrg)}
                  disabled={loggingInId === detailOrg.userId}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-lime)] text-black text-[12.5px] font-bold hover:brightness-95"
                >
                  <LogIn className="size-3.5" />
                  Log in as Org
                </button>
                <button
                  type="button"
                  onClick={() => setDetailOrg(null)}
                  className="p-2 rounded-xl text-sa-fg/55 hover:text-sa-fg hover:bg-sa-fg/8"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {/* Detail Summary Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl bg-sa-bg p-3.5 border border-sa-fg/10">
                <p className="text-[11px] uppercase tracking-wider text-sa-fg/50 font-semibold">Total Clicks</p>
                <p className="text-[20px] font-bold text-[var(--color-lime)] mt-1">{detailOrg.totalClicks}</p>
                <p className="text-[11px] text-sa-fg/50">
                  {detailOrg.registerClicks} reg · {detailOrg.eventPageClicks} views
                </p>
              </div>
              <div className="rounded-2xl bg-sa-bg p-3.5 border border-sa-fg/10">
                <p className="text-[11px] uppercase tracking-wider text-sa-fg/50 font-semibold">Unique Clickers</p>
                <p className="text-[20px] font-bold text-sa-fg mt-1">{detailOrg.uniqueClickPeople}</p>
                <p className="text-[11px] text-sa-fg/50">Signed-in students</p>
              </div>
              <div className="rounded-2xl bg-sa-bg p-3.5 border border-sa-fg/10">
                <p className="text-[11px] uppercase tracking-wider text-sa-fg/50 font-semibold">Registrations</p>
                <p className="text-[20px] font-bold text-emerald-400 mt-1">{detailOrg.totalRegistrations}</p>
                <p className="text-[11px] text-sa-fg/50">
                  {detailOrg.onSiteRegistrations} on-site · {detailOrg.checkedInCount} check-ins
                </p>
              </div>
              <div className="rounded-2xl bg-sa-bg p-3.5 border border-sa-fg/10">
                <p className="text-[11px] uppercase tracking-wider text-sa-fg/50 font-semibold">Org Logins</p>
                <p className="text-[20px] font-bold text-sky-400 mt-1">{detailOrg.orgLoginCount}</p>
                <p className="text-[11px] text-sa-fg/50">
                  {detailOrg.activeSessionsCount} active session{detailOrg.activeSessionsCount === 1 ? "" : "s"}
                </p>
              </div>
            </div>

            {/* Credential & Activity Meta */}
            <div className="rounded-2xl bg-sa-bg p-4 border border-sa-fg/10 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]">
              <div>
                <p className="text-sa-fg/50 text-[11px] uppercase font-semibold">Login ID</p>
                <p className="font-mono text-sa-fg mt-0.5">{detailOrg.loginEmail}</p>
              </div>
              <div>
                <p className="text-sa-fg/50 text-[11px] uppercase font-semibold">Stored Password</p>
                <p className="font-mono text-sa-fg mt-0.5">
                  {detailOrg.password ? detailOrg.password : "Not stored (Google / external auth)"}
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-sa-fg/70">
                <Clock className="size-3.5 text-sa-fg/45" />
                First login: <span className="font-semibold text-sa-fg">{formatIstDate(detailOrg.firstVisitAt)}</span>
              </div>
              <div className="flex items-center gap-1.5 text-sa-fg/70">
                <Clock className="size-3.5 text-sa-fg/45" />
                Last active: <span className="font-semibold text-sa-fg">{formatIstDate(detailOrg.lastVisitAt)}</span>
              </div>
            </div>

            {/* Per-Event Breakdown */}
            <div>
              <h4 className="text-[14px] font-bold text-sa-fg mb-2.5">
                Event-by-Event Breakdown ({detailOrg.events.length})
              </h4>
              {detailOrg.events.length === 0 ? (
                <p className="text-[13px] text-sa-fg/50 py-6 text-center rounded-2xl bg-sa-bg border border-sa-fg/10">
                  This organization has not created any events yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {detailOrg.events.map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-2xl bg-sa-bg border border-sa-fg/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/events/${ev.slug}`}
                            target="_blank"
                            className="font-semibold text-[13.5px] text-sa-fg hover:text-[var(--color-lime)] inline-flex items-center gap-1 truncate"
                          >
                            {ev.title}
                            <ExternalLink className="size-3 shrink-0 opacity-60" />
                          </Link>
                          <StatusBadge value={ev.status} />
                        </div>
                        <p className="text-[11.5px] text-sa-fg/45 mt-0.5">{formatIstDate(ev.date)}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-[12px] shrink-0">
                        <span className="px-2.5 py-1 rounded-lg bg-sa-surface border border-sa-fg/10">
                          <strong className="text-[var(--color-lime)]">{ev.registerClicks + ev.eventPageClicks}</strong>{" "}
                          clicks ({ev.registerClicks} reg · {ev.uniqueClickPeople} people)
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-sa-surface border border-sa-fg/10">
                          <strong className="text-emerald-400">{ev.onSiteRegistrations + ev.registerClicks}</strong>{" "}
                          regs
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-sa-surface border border-sa-fg/10">
                          <strong className="text-sa-fg">{ev.saves}</strong> saves
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

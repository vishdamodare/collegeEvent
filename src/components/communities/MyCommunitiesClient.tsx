"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Calendar,
  CheckCheck,
  Clock,
  Compass,
  Mail,
  Megaphone,
  Plus,
  Settings,
  Sparkles,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  acceptCommunityInvitation,
  type getMyCommunitiesDashboard,
  markCommunityNotificationsRead,
} from "@/actions/communities";
import { CommunityCard } from "@/components/communities/CommunityCard";

type MyDashboardData = NonNullable<Awaited<ReturnType<typeof getMyCommunitiesDashboard>>>;

export function MyCommunitiesClient({ data }: { data: MyDashboardData }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const unreadCount = data.notifications.filter((n) => !n.read).length;

  const handleMarkAllRead = () => {
    startTransition(async () => {
      const res = await markCommunityNotificationsRead();
      if ("error" in res && res.error) toast.error(res.error);
      else {
        toast.success("All community notifications marked as read.");
        router.refresh();
      }
    });
  };

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-32 sm:pt-36 pb-24 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[30px] sm:text-[38px] font-extrabold font-[family-name:var(--font-anton)]">
            My Communities
          </h1>
          <p className="text-[14.5px] text-[var(--color-text-muted)]">
            Your campus clubs, announcements, upcoming events, and notifications in one place.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href="/communities"
            className="h-10 px-4 rounded-full bg-[var(--color-card)] border border-[var(--color-border)] text-[13px] font-semibold inline-flex items-center gap-1.5"
          >
            <Compass className="w-4 h-4" /> Explore
          </Link>
          <Link
            href="/communities/create"
            className="h-10 px-4 rounded-full bg-[var(--color-lime)] text-[#0B0B08] text-[13px] font-bold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Create Community
          </Link>
        </div>
      </div>

      {/* Pending Invitations */}
      {data.invitations.length > 0 && (
        <section className="rounded-3xl bg-[#8B5CF6]/10 border border-[#8B5CF6]/35 p-5 space-y-3">
          <h2 className="text-[17px] font-bold flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#A78BFA]" /> Community Invitations (
            {data.invitations.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.invitations.map((inv) => (
              <div
                key={inv.id}
                className="p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-[14.5px] font-bold">{inv.community.name}</div>
                  <div className="text-[12px] text-[var(--color-text-faint)]">
                    Invited by {inv.inviter.name}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() =>
                    startTransition(async () => {
                      const res = await acceptCommunityInvitation(inv.token);
                      if ("error" in res && res.error) toast.error(res.error);
                      else {
                        toast.success(`Joined ${inv.community.name}!`);
                        router.push(`/communities/${res.slug}`);
                      }
                    })
                  }
                  className="h-9 px-4 rounded-full bg-[var(--color-lime)] text-[#0B0B08] text-[12.5px] font-bold cursor-pointer shrink-0"
                >
                  Accept
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Communities Managed by Student */}
      {data.managed.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-[20px] font-bold font-[family-name:var(--font-anton)] flex items-center gap-2">
            <Settings className="w-4 h-4 text-[#8B5CF6]" /> Communities You Manage
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.managed.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <Link
                    href={`/communities/${c.slug}`}
                    className="text-[15px] font-bold hover:text-[var(--color-lime)] truncate block"
                  >
                    {c.name}
                  </Link>
                  <div className="text-[12px] text-[var(--color-text-faint)]">
                    {c.viewerRole} · {c.memberCount} members
                  </div>
                </div>
                <Link
                  href={`/communities/${c.slug}/settings`}
                  className="px-3.5 py-1.5 rounded-full bg-[#8B5CF6]/15 text-[#A78BFA] text-[12px] font-bold shrink-0"
                >
                  Settings
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Joined Communities */}
      <section className="space-y-4">
        <h2 className="text-[20px] font-bold font-[family-name:var(--font-anton)] flex items-center gap-2">
          <Users className="w-4 h-4 text-[var(--color-lime)]" /> Joined Communities (
          {data.joined.length})
        </h2>
        {data.joined.length === 0 ? (
          <div className="rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)] p-10 text-center">
            <Users className="w-10 h-10 mx-auto text-[var(--color-text-faint)] mb-3" />
            <h3 className="text-[18px] font-bold">You haven&apos;t joined any communities yet</h3>
            <p className="mt-1.5 text-[14px] text-[var(--color-text-muted)] max-w-md mx-auto">
              Discover student councils, tech clubs, and interest groups across colleges.
            </p>
            <Link
              href="/communities"
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--color-lime)] text-[#0B0B08] text-[13.5px] font-bold"
            >
              Explore Communities
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {data.joined.map((c) => (
              <CommunityCard key={c.id} community={c} isAuthenticated />
            ))}
          </div>
        )}
      </section>

      {/* Pending Requests */}
      {data.pendingRequests.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-[18px] font-bold font-[family-name:var(--font-anton)] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[var(--color-butter)]" /> Pending Join Requests
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.pendingRequests.map((req) => (
              <Link
                key={req.id}
                href={`/communities/${req.community.slug}`}
                className="p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] flex items-center justify-between"
              >
                <span className="font-bold text-[14px]">{req.community.name}</span>
                <span className="text-[11.5px] font-semibold text-[var(--color-butter)]">
                  Awaiting Approval
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Announcements + Notifications + Upcoming Events */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Announcements */}
        <section className="rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)] p-5 space-y-4">
          <h2 className="text-[17px] font-bold font-[family-name:var(--font-anton)] flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#8B5CF6]" /> Recent Announcements
          </h2>
          {data.announcements.length === 0 ? (
            <p className="text-[13px] text-[var(--color-text-faint)]">
              No recent announcements from your communities.
            </p>
          ) : (
            <div className="space-y-3">
              {data.announcements.map((a) => (
                <Link
                  key={a.id}
                  href={`/communities/${a.community.slug}`}
                  className="block p-3.5 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] hover:border-[#8B5CF6]"
                >
                  <div className="text-[11.5px] font-bold text-[#A78BFA]">
                    {a.community.name}
                  </div>
                  <div className="text-[13.5px] font-bold mt-0.5 line-clamp-1">{a.title}</div>
                  <p className="text-[12.5px] text-[var(--color-text-muted)] mt-1 line-clamp-2">
                    {a.content}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Upcoming Community Events */}
        <section className="rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)] p-5 space-y-4">
          <h2 className="text-[17px] font-bold font-[family-name:var(--font-anton)] flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[var(--color-lime)]" /> Upcoming Events
          </h2>
          {data.upcomingEvents.length === 0 ? (
            <p className="text-[13px] text-[var(--color-text-faint)]">
              No upcoming events in your communities.
            </p>
          ) : (
            <div className="space-y-3">
              {data.upcomingEvents.map((ev) => (
                <Link
                  key={ev.id}
                  href={`/events/${ev.slug}`}
                  className="block p-3.5 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] hover:border-[var(--color-lime)]"
                >
                  <div className="text-[11.5px] font-bold text-[var(--color-lime)]">
                    {ev.community?.name ?? ev.category.name}
                  </div>
                  <div className="text-[13.5px] font-bold mt-0.5 line-clamp-1">{ev.title}</div>
                  <div className="text-[12px] text-[var(--color-text-faint)] mt-1">
                    {new Date(ev.date).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Community Notifications */}
        <section className="rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[17px] font-bold font-[family-name:var(--font-anton)] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[var(--color-butter)]" />
              Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
            </h2>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={isPending}
                onClick={handleMarkAllRead}
                className="text-[12px] font-semibold text-[#A78BFA] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Mark all read
              </button>
            )}
          </div>
          {data.notifications.length === 0 ? (
            <p className="text-[13px] text-[var(--color-text-faint)]">
              You&apos;re all caught up!
            </p>
          ) : (
            <div className="space-y-2.5">
              {data.notifications.map((n) => (
                <Link
                  key={n.id}
                  href={n.link || "/my-communities"}
                  className="block p-3 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)]"
                >
                  <div className="flex items-start gap-2">
                    {!n.read && (
                      <span className="w-2 h-2 rounded-full bg-[var(--color-lime)] mt-1.5 shrink-0" />
                    )}
                    <p className="text-[13px] text-[var(--color-text-main)] leading-snug">
                      {n.message}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Suggested Communities */}
      {data.suggested.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-[20px] font-bold font-[family-name:var(--font-anton)] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#8B5CF6]" /> Suggested Communities
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {data.suggested.map((c) => (
              <CommunityCard key={c.id} community={c} isAuthenticated />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

import Link from "next/link";
import {
  BadgeCheck,
  CalendarPlus,
  ExternalLink,
  MessageSquare,
  Plus,
  Settings,
  Sparkles,
  Users,
} from "lucide-react";
import { requireAccess } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export default async function AdminCommunitiesPage() {
  const { user } = await requireAccess();

  const memberships = await prisma.communityMember.findMany({
    where: { userId: user.id },
    include: {
      community: {
        select: {
          id: true,
          name: true,
          slug: true,
          category: true,
          visibility: true,
          collegeName: true,
          isVerified: true,
          memberCount: true,
          postCount: true,
          logoUrl: true,
          coverUrl: true,
          _count: {
            select: {
              events: true,
              joinRequests: { where: { status: "PENDING" } },
              reports: { where: { status: "PENDING" } },
            },
          },
        },
      },
    },
    orderBy: { joinedAt: "desc" },
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-[26px] font-bold text-[var(--ink)]">
            Your Communities
          </h1>
          <p className="text-[13.5px] text-[var(--ink-2)] mt-1">
            Create communities, link your CollegeEvent listings, and manage members & announcements.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/events/create"
            className="h-10 px-4 rounded-xl border border-[var(--desk-line-strong)] text-[13px] font-semibold text-[var(--ink)] hover:bg-[var(--desk-raised)] inline-flex items-center gap-2"
          >
            <CalendarPlus className="w-4 h-4" /> Create Event
          </Link>
          <Link
            href="/communities/create"
            className="h-10 px-4 rounded-xl bg-[var(--color-lime)] text-[#0B0B08] text-[13px] font-bold inline-flex items-center gap-2 hover:opacity-90"
          >
            <Plus className="w-4 h-4" /> Create Community
          </Link>
        </div>
      </div>

      {memberships.length === 0 ? (
        <div className="rounded-2xl border border-[var(--desk-line)] bg-[var(--desk-raised)] p-8 sm:p-12 text-center">
          <Sparkles className="w-10 h-10 mx-auto text-[#A78BFA] mb-3" />
          <h2 className="text-[18px] font-bold text-[var(--ink)]">
            No communities created yet
          </h2>
          <p className="text-[13.5px] text-[var(--ink-2)] max-w-md mx-auto mt-1.5">
            Launch a campus community for your club, council, or department and connect your events directly to it.
          </p>
          <Link
            href="/communities/create"
            className="mt-5 inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[var(--color-lime)] text-[#0B0B08] text-[13.5px] font-bold"
          >
            <Plus className="w-4 h-4" /> Create Your First Community
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {memberships.map(({ community, role }) => (
            <div
              key={community.id}
              className="rounded-2xl border border-[var(--desk-line)] bg-[var(--desk-raised)] overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="h-24 w-full bg-[var(--desk)] overflow-hidden relative">
                  {community.coverUrl ? (
                    <img
                      src={community.coverUrl}
                      alt={`${community.name} banner`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#7C3AED]/25 via-[var(--desk)] to-[var(--color-lime)]/10" />
                  )}
                </div>

                <div className="p-5 pt-0">
                  <div className="flex items-end justify-between gap-3 -mt-6 mb-3 relative z-10">
                    <div className="w-12 h-12 rounded-xl border-2 border-[var(--desk-raised)] bg-[var(--desk)] overflow-hidden flex items-center justify-center shrink-0">
                      {community.logoUrl ? (
                        <img
                          src={community.logoUrl}
                          alt={`${community.name} logo`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-[14px] font-bold text-[var(--ink)]">
                          {community.name.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-[#8B5CF6]/15 text-[#A78BFA] shrink-0">
                      {role}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-[16px] font-bold text-[var(--ink)] truncate">
                        {community.name}
                      </h3>
                      {community.isVerified && (
                        <BadgeCheck className="w-4 h-4 text-[#8B5CF6] shrink-0" />
                      )}
                    </div>
                    <p className="text-[12.5px] text-[var(--ink-2)] truncate mt-0.5">
                      {community.collegeName || community.category}
                    </p>
                  </div>

                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-xl border border-[var(--desk-line)] bg-[var(--desk)]">
                    <div className="text-[11px] text-[var(--ink-2)] flex items-center justify-center gap-1">
                      <Users className="w-3 h-3" /> Members
                    </div>
                    <div className="text-[15px] font-bold text-[var(--ink)] mt-0.5">
                      {community.memberCount}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl border border-[var(--desk-line)] bg-[var(--desk)]">
                    <div className="text-[11px] text-[var(--ink-2)] flex items-center justify-center gap-1">
                      <MessageSquare className="w-3 h-3" /> Posts
                    </div>
                    <div className="text-[15px] font-bold text-[var(--ink)] mt-0.5">
                      {community.postCount}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl border border-[var(--desk-line)] bg-[var(--desk)]">
                    <div className="text-[11px] text-[var(--ink-2)]">Events</div>
                    <div className="text-[15px] font-bold text-[var(--ink)] mt-0.5">
                      {community._count.events}
                    </div>
                  </div>
                </div>

                {(community._count.joinRequests > 0 || community._count.reports > 0) && (
                  <div className="mt-3 text-[12px] text-[var(--color-butter)] font-medium">
                    {community._count.joinRequests > 0
                      ? `${community._count.joinRequests} pending join request(s) · `
                      : ""}
                    {community._count.reports > 0
                      ? `${community._count.reports} open report(s)`
                      : ""}
                  </div>
                )}
              </div>
              </div>

              <div className="px-5 pb-5 pt-3 border-t border-[var(--desk-line)] flex items-center gap-2">
                <Link
                  href={`/communities/${community.slug}`}
                  className="flex-1 h-9 px-3 rounded-xl border border-[var(--desk-line-strong)] text-[12.5px] font-semibold text-[var(--ink)] hover:bg-[var(--desk)] inline-flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Open
                </Link>
                <Link
                  href={`/communities/${community.slug}/settings`}
                  className="flex-1 h-9 px-3 rounded-xl bg-[#8B5CF6] text-white text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 hover:opacity-90"
                >
                  <Settings className="w-3.5 h-3.5" /> Manage
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Building2,
  Calendar,
  Clock,
  Info,
  Lock,
  LogOut,
  MapPin,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import type { CommunityMemberRole } from "@prisma/client";
import { cn } from "@/utils/cn";
import { formatEventDateLong, formatEventDateShort } from "@/lib/date-ist";
import {
  canManageCommunity,
  canModerateCommunity,
  COMMUNITY_TYPE_META,
  COMMUNITY_VISIBILITY_META,
} from "@/lib/communities";
import {
  acceptCommunityInvitation,
  joinOrRequestCommunity,
  leaveCommunity,
  type getCommunityProfile,
} from "@/actions/communities";
import {
  CommunityFeedClient,
  type FeedPost,
} from "@/components/communities/CommunityFeedClient";

type ProfilePayload = NonNullable<Awaited<ReturnType<typeof getCommunityProfile>>>;

interface CommunityProfileClientProps {
  data: ProfilePayload;
  initialPosts: FeedPost[];
  currentUserId: string | null;
}

export function CommunityProfileClient({
  data,
  initialPosts,
  currentUserId,
}: CommunityProfileClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState<"FEED" | "EVENTS" | "MEMBERS" | "ABOUT">("FEED");
  const [memberSearch, setMemberSearch] = useState("");

  const { community, viewerRole, viewerRequestStatus, isPrivateLocked, hasValidInvite, inviteToken } =
    data;

  const initials = community.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  const now = new Date();
  const upcomingEvents = data.events.filter((e) => new Date(e.date) >= now);
  const pastEvents = data.events.filter((e) => new Date(e.date) < now);

  const filteredMembers = data.members.filter((m) => {
    if (!memberSearch.trim()) return true;
    const q = memberSearch.toLowerCase();
    return (
      m.user.name.toLowerCase().includes(q) ||
      (m.user.studentProfile?.college ?? "").toLowerCase().includes(q) ||
      m.role.toLowerCase().includes(q)
    );
  });

  const handleJoin = () => {
    if (!currentUserId) {
      router.push(`/login?callbackUrl=${encodeURIComponent(`/communities/${community.slug}`)}`);
      return;
    }
    startTransition(async () => {
      const res =
        hasValidInvite && inviteToken
          ? await acceptCommunityInvitation(inviteToken)
          : await joinOrRequestCommunity(community.id);

      if ("error" in res && res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(
        "status" in res && res.status === "PENDING"
          ? "Join request sent!"
          : `Welcome to ${community.name}!`
      );
      router.refresh();
    });
  };

  const handleLeave = () => {
    startTransition(async () => {
      const res = await leaveCommunity(community.id);
      if ("error" in res && res.error) toast.error(res.error);
      else {
        toast.success("You left the community.");
        router.refresh();
      }
    });
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/communities/${community.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Community link copied!");
    } catch {
      toast.info(url);
    }
  };

  return (
    <div className="min-h-screen pb-24 pt-24 sm:pt-28">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6">
        {/* Contained Cover Banner — keeps 16:9 artwork framed cleanly on desktop & mobile */}
        <div className="relative h-44 sm:h-64 md:h-72 lg:h-80 w-full rounded-2xl sm:rounded-3xl bg-[var(--color-bg-elevated)] overflow-hidden border border-[var(--color-border)]">
          {community.coverUrl ? (
            <Image
              src={community.coverUrl}
              alt={`${community.name} cover`}
              fill
              priority
              sizes="(max-width: 1160px) 100vw, 1160px"
              className="object-cover object-[center_22%]"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#6D28D9]/30 via-[var(--color-bg-elevated)] to-[var(--color-lime)]/15" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        </div>

        {/* Profile Header — clean left-aligned typography, action buttons opposite avatar */}
        <div className="relative pb-6">
          <div className="flex items-end justify-between gap-4 -mt-10 sm:-mt-12 px-1 sm:px-2 mb-4 relative z-10">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl sm:rounded-3xl bg-[var(--color-bg-elevated)] border-4 border-[var(--color-background)] overflow-hidden flex items-center justify-center shrink-0 shadow-xl relative">
              {community.logoUrl ? (
                <Image
                  src={community.logoUrl}
                  alt={`${community.name} logo`}
                  fill
                  priority
                  sizes="96px"
                  className="object-cover"
                />
              ) : (
                <span className="text-[24px] font-extrabold font-[family-name:var(--font-anton)]">
                  {initials || "CE"}
                </span>
              )}
            </div>

            {/* Header Actions */}
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              {viewerRole ? (
                <>
                  {viewerRole !== "OWNER" && (
                    <button
                      type="button"
                      onClick={handleLeave}
                      disabled={isPending}
                      className="h-9 px-3.5 rounded-full bg-[var(--color-card)] border border-[var(--color-border)] hover:border-[var(--color-coral)] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Joined
                    </button>
                  )}
                  {canModerateCommunity(viewerRole) && (
                    <Link
                      href={`/communities/${community.slug}/settings`}
                      className="h-9 px-4 rounded-full bg-[#8B5CF6] text-white text-[12.5px] font-bold inline-flex items-center gap-1.5"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      {canManageCommunity(viewerRole) ? "Manage" : "Moderation"}
                    </Link>
                  )}
                </>
              ) : viewerRequestStatus === "PENDING" ? (
                <span className="h-9 px-4 rounded-full bg-[var(--color-butter)]/15 border border-[var(--color-butter)]/30 text-[var(--color-butter)] text-[12.5px] font-bold inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Pending
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleJoin}
                  disabled={isPending}
                  className="h-9 px-5 rounded-full bg-[var(--color-lime)] text-[#0B0B08] text-[13px] font-bold cursor-pointer disabled:opacity-50"
                >
                  {hasValidInvite
                    ? "Accept Invite"
                    : community.visibility === "APPROVAL_REQUIRED"
                      ? "Request to Join"
                      : community.visibility === "PRIVATE"
                        ? "Private"
                        : "Join Community"}
                </button>
              )}

              <button
                type="button"
                onClick={handleShare}
                aria-label="Share community"
                className="h-9 px-3.5 rounded-full bg-[var(--color-card)] border border-[var(--color-border)] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Share</span>
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[26px] sm:text-[32px] font-extrabold font-[family-name:var(--font-anton)] leading-tight text-[var(--color-text-main)]">
                {community.name}
              </h1>
              {community.isVerified && (
                <BadgeCheck
                  className="w-5 h-5 sm:w-6 sm:h-6 text-[#8B5CF6]"
                  aria-label="Verified Community"
                />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[var(--color-text-muted)]">
              <span className="font-semibold text-[var(--color-text-main)]">
                {community.category}
              </span>
              <span aria-hidden className="text-[var(--color-text-faint)]">·</span>
              <span>{COMMUNITY_TYPE_META[community.communityType].label}</span>
              <span aria-hidden className="text-[var(--color-text-faint)]">·</span>
              <span className="inline-flex items-center gap-1">
                {community.visibility === "PRIVATE" ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5" />
                )}
                {COMMUNITY_VISIBILITY_META[community.visibility].label}
              </span>
              {community.collegeName && (
                <>
                  <span aria-hidden className="text-[var(--color-text-faint)]">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5" />
                    {community.collegeSlug ? (
                      <Link
                        href={`/colleges/${community.collegeSlug}`}
                        className="hover:text-[var(--color-lime)] underline-offset-4 hover:underline"
                      >
                        {community.collegeName}
                      </Link>
                    ) : (
                      community.collegeName
                    )}
                  </span>
                </>
              )}
              <span aria-hidden className="text-[var(--color-text-faint)]">·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--color-text-main)]">
                <Users className="w-3.5 h-3.5 text-[var(--color-text-faint)]" />
                {community.memberCount.toLocaleString()}{" "}
                {community.memberCount === 1 ? "member" : "members"}
              </span>
            </div>

            <p className="text-[14.5px] text-[var(--color-text-muted)] max-w-3xl leading-relaxed pt-1">
              {community.description}
            </p>
          </div>
        </div>

        {/* Private Gate */}
        {isPrivateLocked ? (
          <div className="my-12 rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)] p-10 text-center max-w-xl mx-auto">
            <Lock className="w-10 h-10 mx-auto text-[#A78BFA] mb-3" />
            <h2 className="text-[20px] font-bold text-[var(--color-text-main)]">
              This is a Private Community
            </h2>
            <p className="mt-2 text-[14px] text-[var(--color-text-muted)]">
              Posts, events, and member lists are visible only to invited members.
              {hasValidInvite
                ? " You have a valid invitation — click Accept Invitation above to join."
                : " Ask a community admin for an invite link to join."}
            </p>
          </div>
        ) : (
          <>
            {/* Clean Underline Navigation Tabs */}
            <div className="grid grid-cols-4 sm:flex sm:items-center gap-1 sm:gap-6 border-b border-[var(--color-border)]">
              {(
                [
                  ["FEED", "Feed", community.postCount],
                  ["EVENTS", "Events", data.events.length],
                  ["MEMBERS", "Members", community.memberCount],
                  ["ABOUT", "About", null],
                ] as const
              ).map(([key, label, count]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={cn(
                    "py-3 text-[13px] sm:text-[14px] font-semibold whitespace-nowrap transition-colors cursor-pointer text-center border-b-2 -mb-px",
                    tab === key
                      ? "border-[var(--color-lime)] text-[var(--color-text-main)]"
                      : "border-transparent text-[var(--color-text-faint)] hover:text-[var(--color-text-main)]"
                  )}
                >
                  {label}
                  {count !== null ? (
                    <span className="ml-1 text-[11.5px] opacity-70">({count})</span>
                  ) : null}
                </button>
              ))}
            </div>

            {/* Tab Panels */}
            <div className="mt-6">
              {tab === "FEED" && (
                <CommunityFeedClient
                  communityId={community.id}
                  communitySlug={community.slug}
                  initialPosts={initialPosts}
                  viewerRole={viewerRole as CommunityMemberRole | null}
                  currentUserId={currentUserId}
                  communityEvents={data.events.map((e) => ({
                    id: e.id,
                    title: e.title,
                    slug: e.slug,
                    date: e.date,
                  }))}
                />
              )}

              {tab === "EVENTS" && (
                <div className="space-y-8">
                  {canManageCommunity(viewerRole) && (
                    <div className="p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="text-[14px] font-bold text-[var(--color-text-main)]">
                          Connect CollegeEvent Listings
                        </div>
                        <p className="text-[12.5px] text-[var(--color-text-muted)]">
                          Associate your existing CollegeEvent events or create a new event from your Organizer Console.
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Link
                          href={`/communities/${community.slug}/settings#events`}
                          className="px-4 py-2 rounded-full bg-[#8B5CF6] text-white text-[12.5px] font-bold"
                        >
                          Link Existing Event
                        </Link>
                      </div>
                    </div>
                  )}

                  <div>
                    <h2 className="text-[19px] font-bold font-[family-name:var(--font-anton)] mb-4">
                      Upcoming Events ({upcomingEvents.length})
                    </h2>
                    {upcomingEvents.length === 0 ? (
                      <div className="p-8 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] text-center text-[13.5px] text-[var(--color-text-muted)]">
                        No upcoming events scheduled yet.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {upcomingEvents.map((ev) => (
                          <Link
                            key={ev.id}
                            href={`/events/${ev.slug}`}
                            className="group rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] hover:border-[var(--color-lime)] overflow-hidden transition-colors"
                          >
                            <div className="h-36 bg-[var(--color-bg-elevated)] overflow-hidden">
                              {ev.images[0]?.url ? (
                                <img
                                  src={ev.images[0].url}
                                  alt={ev.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[var(--color-text-faint)]">
                                  <Calendar className="w-8 h-8" />
                                </div>
                              )}
                            </div>
                            <div className="p-4">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-lime)]">
                                {ev.category.name}
                              </span>
                              <h3 className="mt-1 text-[15.5px] font-bold text-[var(--color-text-main)] line-clamp-1">
                                {ev.title}
                              </h3>
                              <div className="mt-2 space-y-1 text-[12px] text-[var(--color-text-faint)]">
                                <div className="flex items-center gap-1.5">
                                  <Calendar className="w-3.5 h-3.5" />
                                  {formatEventDateShort(ev.date)}
                                </div>
                                <div className="flex items-center gap-1.5 truncate">
                                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate">{ev.location}</span>
                                </div>
                              </div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  {pastEvents.length > 0 && (
                    <div>
                      <h2 className="text-[18px] font-bold font-[family-name:var(--font-anton)] mb-4 text-[var(--color-text-muted)]">
                        Past Events ({pastEvents.length})
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 opacity-80">
                        {pastEvents.map((ev) => (
                          <Link
                            key={ev.id}
                            href={`/events/${ev.slug}`}
                            className="p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] hover:border-[var(--color-border-bright)]"
                          >
                            <h3 className="text-[15px] font-bold text-[var(--color-text-main)]">
                              {ev.title}
                            </h3>
                            <p className="mt-1 text-[12px] text-[var(--color-text-faint)]">
                              {formatEventDateShort(ev.date)}
                            </p>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {tab === "MEMBERS" && (
                <div className="space-y-4">
                  <div className="relative max-w-md">
                    <Search className="w-4 h-4 text-[var(--color-text-faint)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      placeholder="Search members by name, college, or role..."
                      className="w-full h-10 pl-10 pr-4 rounded-xl bg-[var(--color-card)] border border-[var(--color-border)] text-[13.5px]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {filteredMembers.map((m) => {
                      const av = m.user.studentProfile?.profileImage || m.user.image;
                      return (
                        <div
                          key={m.id}
                          className="p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {av ? (
                              <img
                                src={av}
                                alt={m.user.name}
                                className="w-10 h-10 rounded-full object-cover shrink-0"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-[#8B5CF6]/20 text-[#A78BFA] font-bold flex items-center justify-center shrink-0">
                                {m.user.name[0]?.toUpperCase() ?? "U"}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="text-[14px] font-bold text-[var(--color-text-main)] truncate">
                                {m.user.name}
                              </div>
                              <div className="text-[12px] text-[var(--color-text-faint)] truncate">
                                {m.user.studentProfile?.college || "CollegeEvent Member"}
                              </div>
                            </div>
                          </div>
                          <span
                            className={cn(
                              "px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase shrink-0",
                              m.role === "OWNER"
                                ? "bg-[var(--color-lime)]/15 text-[var(--color-lime)]"
                                : m.role === "ADMIN" || m.role === "MODERATOR"
                                  ? "bg-[#8B5CF6]/15 text-[#A78BFA]"
                                  : "bg-[var(--color-bg-elevated)] text-[var(--color-text-faint)]"
                            )}
                          >
                            {m.role}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {tab === "ABOUT" && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 space-y-6">
                    <div className="p-6 rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)] space-y-3">
                      <h2 className="text-[18px] font-bold font-[family-name:var(--font-anton)] flex items-center gap-2">
                        <Info className="w-4 h-4 text-[#8B5CF6]" /> About this Community
                      </h2>
                      <p className="text-[14px] text-[var(--color-text-muted)] whitespace-pre-line leading-relaxed">
                        {community.description}
                      </p>
                      {community.mission && (
                        <div className="pt-3 border-t border-[var(--color-border)]">
                          <h3 className="text-[13px] font-bold uppercase tracking-wider text-[var(--color-text-faint)] mb-1">
                            Mission & Purpose
                          </h3>
                          <p className="text-[14px] text-[var(--color-text-muted)] whitespace-pre-line">
                            {community.mission}
                          </p>
                        </div>
                      )}
                    </div>

                    {community.rules && (
                      <div className="p-6 rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)] space-y-3">
                        <h2 className="text-[18px] font-bold font-[family-name:var(--font-anton)]">
                          Community Rules
                        </h2>
                        <p className="text-[14px] text-[var(--color-text-muted)] whitespace-pre-line leading-relaxed">
                          {community.rules}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div className="p-5 rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)] space-y-3 text-[13.5px]">
                      <h3 className="text-[15px] font-bold text-[var(--color-text-main)]">
                        Community Info
                      </h3>
                      {community.collegeName && (
                        <div>
                          <span className="text-[var(--color-text-faint)] block text-[12px]">
                            College
                          </span>
                          <span className="font-semibold">{community.collegeName}</span>
                        </div>
                      )}
                      {(community.city || community.state) && (
                        <div>
                          <span className="text-[var(--color-text-faint)] block text-[12px]">
                            Location
                          </span>
                          <span className="font-semibold">
                            {[community.city, community.state].filter(Boolean).join(", ")}
                          </span>
                        </div>
                      )}
                      <div>
                        <span className="text-[var(--color-text-faint)] block text-[12px]">
                          Created
                        </span>
                        <span className="font-semibold">
                          {formatEventDateLong(community.createdAt)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[var(--color-text-faint)] block text-[12px]">
                          Founder / Admin
                        </span>
                        <span className="font-semibold">{community.creator.name}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

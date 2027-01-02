"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BadgeCheck,
  Building2,
  Clock,
  Lock,
  MessageSquare,
  ShieldCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/utils/cn";
import { joinOrRequestCommunity, type CommunityCardData } from "@/actions/communities";
import { COMMUNITY_TYPE_META } from "@/lib/communities";

interface CommunityCardProps {
  community: CommunityCardData;
  isAuthenticated?: boolean;
  onStatusChange?: () => void;
}

export function CommunityCard({
  community,
  isAuthenticated = false,
  onStatusChange,
}: CommunityCardProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [role, setRole] = useState<string | null>(community.viewerRole ?? null);
  const [reqStatus, setReqStatus] = useState<string | null>(
    community.viewerRequestStatus ?? null
  );
  const [memberCount, setMemberCount] = useState(community.memberCount);

  const initials = community.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  const handleJoin = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      router.push(`/login?callbackUrl=${encodeURIComponent(`/communities/${community.slug}`)}`);
      return;
    }

    startTransition(async () => {
      const res = await joinOrRequestCommunity(community.id);
      if ("error" in res && res.error) {
        toast.error(res.error);
        return;
      }
      if (res.status === "JOINED") {
        setRole("MEMBER");
        setMemberCount((c) => c + 1);
        toast.success(`Joined ${community.name}!`);
      } else if (res.status === "PENDING") {
        setReqStatus("PENDING");
        toast.success("Join request sent to community admins.");
      }
      onStatusChange?.();
    });
  };

  const typeBadge =
    COMMUNITY_TYPE_META[community.communityType]?.badge ?? "Community";

  return (
    <div
      onClick={() => router.push(`/communities/${community.slug}`)}
      className="group relative flex flex-col rounded-[24px] bg-[var(--color-card)] border border-[var(--color-border)] hover:border-[#8B5CF6]/50 overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-20px_rgba(139,92,246,0.35)] cursor-pointer"
    >
      {/* Cover */}
      <Link
        href={`/communities/${community.slug}`}
        prefetch
        onClick={(e) => e.stopPropagation()}
        className="block relative h-28 w-full overflow-hidden bg-[var(--color-bg-elevated)]"
      >
        {community.coverUrl ? (
          <Image
            src={community.coverUrl}
            alt={`${community.name} cover`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 320px"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#7C3AED]/30 via-[#8B5CF6]/10 to-[var(--color-lime)]/15" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="px-2.5 py-1 rounded-full text-[10.5px] font-semibold bg-black/55 text-white/95 backdrop-blur-md border border-white/10 truncate max-w-[65%]">
            {community.category}
          </span>

          {community.visibility === "PRIVATE" ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-semibold bg-black/65 text-white backdrop-blur-md border border-white/10 shrink-0">
              <Lock className="w-3 h-3" /> Private
            </span>
          ) : community.visibility === "APPROVAL_REQUIRED" ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-semibold bg-black/65 text-white backdrop-blur-md border border-white/10 shrink-0">
              <ShieldCheck className="w-3 h-3" /> Approval
            </span>
          ) : null}
        </div>
      </Link>

      {/* Body */}
      <div className="flex-1 flex flex-col px-4 sm:px-5 pb-4 pt-0">
        {/* Overlapping Logo + Quick Open Icon */}
        <div className="flex items-end justify-between gap-3 -mt-8 mb-3 relative z-10">
          <Link
            href={`/communities/${community.slug}`}
            prefetch
            onClick={(e) => e.stopPropagation()}
            className="relative w-16 h-16 rounded-2xl bg-[var(--color-bg-elevated)] border-[3px] border-[var(--color-background)] overflow-hidden flex items-center justify-center shrink-0 shadow-lg"
          >
            {community.logoUrl ? (
              <Image
                src={community.logoUrl}
                alt={`${community.name} logo`}
                fill
                sizes="64px"
                className="object-cover"
              />
            ) : (
              <span className="text-[18px] font-extrabold font-[family-name:var(--font-anton)] text-[var(--color-text-main)]">
                {initials || "CE"}
              </span>
            )}
          </Link>

          <Link
            href={`/communities/${community.slug}`}
            prefetch
            onClick={(e) => e.stopPropagation()}
            aria-label={`Open ${community.name}`}
            className="w-8 h-8 rounded-full bg-[var(--color-bg-elevated)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-faint)] group-hover:text-[var(--color-text-main)] group-hover:border-[var(--color-border-bright)] transition-colors"
          >
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        <Link
          href={`/communities/${community.slug}`}
          prefetch
          onClick={(e) => e.stopPropagation()}
          className="group/title block"
        >
          <div className="flex items-center gap-1.5">
            <h3 className="text-[17.5px] font-bold text-[var(--color-text-main)] group-hover/title:text-[#8B5CF6] transition-colors line-clamp-1">
              {community.name}
            </h3>
            {community.isVerified && (
              <BadgeCheck
                className="w-4 h-4 text-[#8B5CF6] shrink-0"
                aria-label="Verified community"
              />
            )}
          </div>
        </Link>

        {community.collegeName ? (
          <div className="flex items-center gap-1.5 mt-1 text-[12.5px] font-medium text-[var(--color-text-muted)]">
            <Building2 className="w-3.5 h-3.5 shrink-0 text-[#8B5CF6]" />
            <span className="truncate">{community.collegeName}</span>
          </div>
        ) : (
          <div className="mt-1 text-[12px] font-medium text-[var(--color-text-faint)]">
            {typeBadge}
          </div>
        )}

        <p className="mt-2.5 text-[13px] leading-relaxed text-[var(--color-text-muted)] line-clamp-2 flex-1">
          {community.description}
        </p>

        {/* Stats + Action */}
        <div className="mt-4 pt-3 border-t border-[var(--color-border)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-[12px] text-[var(--color-text-faint)]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-text-main)]">
              <Users className="w-3.5 h-3.5 text-[#8B5CF6]" />
              {memberCount.toLocaleString()}
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="w-3.5 h-3.5" />
              {community.postCount}
            </span>
          </div>

          {role ? (
            <Link
              href={`/communities/${community.slug}`}
              className={cn(
                "px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-colors",
                "bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[var(--color-text-main)] hover:border-[#8B5CF6]"
              )}
            >
              {role === "OWNER" || role === "ADMIN" ? "Manage" : "Joined"}
            </Link>
          ) : reqStatus === "PENDING" ? (
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-semibold bg-[var(--color-butter)]/15 text-[var(--color-butter)] border border-[var(--color-butter)]/30">
              <Clock className="w-3 h-3" /> Pending
            </span>
          ) : community.visibility === "PRIVATE" ? (
            <Link
              href={`/communities/${community.slug}`}
              className="px-3.5 py-1.5 rounded-full text-[12px] font-semibold bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors"
            >
              Invite Only
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleJoin}
              disabled={isPending}
              className="px-4 py-1.5 rounded-full text-[12px] font-bold bg-[var(--color-lime)] text-[#0B0B08] hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
            >
              {isPending
                ? "..."
                : community.visibility === "APPROVAL_REQUIRED"
                  ? "Request"
                  : "Join"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

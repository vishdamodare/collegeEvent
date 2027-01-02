"use client";

import { useState, useTransition } from "react";
import { formatEventDateShort } from "@/lib/date-ist";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  BarChart3,
  Calendar,
  Check,
  Flag,
  Mail,
  Shield,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type {
  CommunityMemberRole,
  CommunityType,
  CommunityVisibility,
} from "@prisma/client";
import { cn } from "@/utils/cn";
import {
  canLinkCommunityEvents,
  canManageAdmins,
  canManageCommunity,
  COMMUNITY_CATEGORIES,
  COMMUNITY_TYPE_META,
  COMMUNITY_VISIBILITY_META,
} from "@/lib/communities";
import {
  deleteCommunity,
  type getCommunitySettingsData,
  inviteToCommunity,
  removeCommunityMember,
  reviewCommunityReport,
  reviewJoinRequest,
  submitVerificationRequest,
  toggleCommunityEventLink,
  transferOwnership,
  updateCommunitySettings,
  updateMemberRole,
} from "@/actions/community-admin";
import { uploadImage } from "@/lib/uploadImage";

type SettingsPayload = Exclude<
  Awaited<ReturnType<typeof getCommunitySettingsData>>,
  { error: string }
>;

export function CommunitySettingsClient({ data }: { data: SettingsPayload }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const { community, viewerRole, analytics, linkableEvents } = data;

  const isAdmin = canManageCommunity(viewerRole);
  const isOwner = canManageAdmins(viewerRole);

  // Edit info state
  const [name, setName] = useState(community.name);
  const [description, setDescription] = useState(community.description);
  const [mission, setMission] = useState(community.mission ?? "");
  const [rules, setRules] = useState(community.rules ?? "");
  const [category, setCategory] = useState(community.category);
  const [communityType, setCommunityType] = useState<CommunityType>(community.communityType);
  const [visibility, setVisibility] = useState<CommunityVisibility>(community.visibility);
  const [logoUrl, setLogoUrl] = useState(community.logoUrl ?? "");
  const [coverUrl, setCoverUrl] = useState(community.coverUrl ?? "");
  const [collegeName, setCollegeName] = useState(community.collegeName ?? "");
  const [city, setCity] = useState(community.city ?? "");
  const [stateName, setStateName] = useState(community.state ?? "");

  // Invite & Verification state
  const [inviteEmail, setInviteEmail] = useState("");
  const [verOrg, setVerOrg] = useState(community.name);
  const [verRole, setVerRole] = useState("");
  const [verEmail, setVerEmail] = useState("");
  const [verNotes, setVerNotes] = useState("");

  const handleSaveGeneral = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateCommunitySettings({
        communityId: community.id,
        name,
        description,
        mission: mission || null,
        rules: rules || null,
        logoUrl: logoUrl || null,
        coverUrl: coverUrl || null,
        category,
        communityType,
        visibility,
        collegeName: collegeName || null,
        collegeSlug: community.collegeSlug,
        university: community.university,
        city: city || null,
        state: stateName || null,
      });
      if ("error" in res && res.error) toast.error(res.error);
      else {
        toast.success("Community settings saved.");
        router.refresh();
      }
    });
  };

  const handleUpload = async (file: File | undefined, kind: "logo" | "cover") => {
    if (!file) return;
    try {
      const url = await uploadImage(file, "communities");
      if (kind === "logo") setLogoUrl(url);
      else setCoverUrl(url);
      toast.success("Image uploaded. Click Save Changes to apply.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    }
  };

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await inviteToCommunity(community.id, inviteEmail);
      if ("error" in res && res.error) toast.error(res.error);
      else {
        toast.success("Invitation created!");
        setInviteEmail("");
        router.refresh();
      }
    });
  };

  const handleVerification = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await submitVerificationRequest({
        communityId: community.id,
        organizationName: verOrg,
        roleTitle: verRole,
        officialEmail: verEmail,
        notes: verNotes,
      });
      if ("error" in res && res.error) toast.error(res.error);
      else {
        toast.success("Verification request submitted for review.");
        router.refresh();
      }
    });
  };

  const latestVer = community.verificationRequests[0];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-32 sm:pt-36 pb-24 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href={`/communities/${community.slug}`}
            className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] mb-2"
          >
            <ArrowLeft className="w-4 h-4" /> Back to {community.name}
          </Link>
          <h1 className="text-[28px] sm:text-[34px] font-extrabold font-[family-name:var(--font-anton)]">
            Community Admin & Moderation
          </h1>
          <p className="text-[13.5px] text-[var(--color-text-muted)]">
            Your role: <span className="font-bold text-[#A78BFA]">{viewerRole}</span>
          </p>
        </div>
      </div>

      {/* Analytics Summary */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          ["Members", analytics.memberCount],
          ["Posts", analytics.postCount],
          ["Reactions", analytics.totalReactions],
          ["Comments", analytics.totalComments],
          ["Polls", analytics.totalPolls],
          ["Events", analytics.eventCount],
        ].map(([label, value]) => (
          <div
            key={String(label)}
            className="p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)]"
          >
            <div className="text-[11.5px] uppercase tracking-wider text-[var(--color-text-faint)] font-semibold flex items-center gap-1">
              <BarChart3 className="w-3 h-3" /> {label}
            </div>
            <div className="mt-1 text-[22px] font-extrabold font-[family-name:var(--font-anton)]">
              {Number(value).toLocaleString()}
            </div>
          </div>
        ))}
      </section>

      {/* Pending Join Requests */}
      <section className="rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)] p-6 space-y-4">
        <h2 className="text-[18px] font-bold font-[family-name:var(--font-anton)] flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-[var(--color-lime)]" />
          Pending Join Requests ({community.joinRequests.length})
        </h2>
        {community.joinRequests.length === 0 ? (
          <p className="text-[13.5px] text-[var(--color-text-faint)]">
            No pending membership requests.
          </p>
        ) : (
          <div className="space-y-2.5">
            {community.joinRequests.map((req) => (
              <div
                key={req.id}
                className="p-4 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="text-[14px] font-bold">{req.user.name}</div>
                  <div className="text-[12px] text-[var(--color-text-faint)]">
                    {req.user.studentProfile?.college || req.user.email}
                  </div>
                  {req.message && (
                    <p className="text-[12.5px] text-[var(--color-text-muted)] mt-1">
                      &ldquo;{req.message}&rdquo;
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      startTransition(async () => {
                        const res = await reviewJoinRequest(req.id, "APPROVED");
                        if ("error" in res && res.error) toast.error(res.error);
                        else {
                          toast.success("Member approved!");
                          router.refresh();
                        }
                      })
                    }
                    className="h-9 px-3.5 rounded-full bg-[var(--color-lime)] text-[#0B0B08] text-[12.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      startTransition(async () => {
                        const res = await reviewJoinRequest(req.id, "REJECTED");
                        if ("error" in res && res.error) toast.error(res.error);
                        else {
                          toast.success("Request declined.");
                          router.refresh();
                        }
                      })
                    }
                    className="h-9 px-3.5 rounded-full bg-[var(--color-card)] border border-[var(--color-border)] text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Reported Content */}
      <section className="rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)] p-6 space-y-4">
        <h2 className="text-[18px] font-bold font-[family-name:var(--font-anton)] flex items-center gap-2">
          <Flag className="w-4 h-4 text-[var(--color-coral)]" />
          Reported Content ({community.reports.length})
        </h2>
        {community.reports.length === 0 ? (
          <p className="text-[13.5px] text-[var(--color-text-faint)]">
            No open content reports.
          </p>
        ) : (
          <div className="space-y-2.5">
            {community.reports.map((rep) => (
              <div
                key={rep.id}
                className="p-4 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="text-[13px] font-bold text-[var(--color-coral)]">
                    {rep.reason}
                  </div>
                  <div className="text-[13px] text-[var(--color-text-main)] mt-1">
                    {rep.post ? `Post: ${rep.post.title}` : `Comment: ${rep.comment?.content}`}
                  </div>
                  <div className="text-[11.5px] text-[var(--color-text-faint)] mt-0.5">
                    Reported by {rep.reporter.name}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      startTransition(async () => {
                        await reviewCommunityReport(rep.id, "RESOLVED", "Reviewed by moderator");
                        toast.success("Report resolved.");
                        router.refresh();
                      })
                    }
                    className="h-8 px-3 rounded-full bg-[var(--color-lime)] text-[#0B0B08] text-[12px] font-bold cursor-pointer"
                  >
                    Resolve
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      startTransition(async () => {
                        await reviewCommunityReport(rep.id, "DISMISSED");
                        toast.success("Report dismissed.");
                        router.refresh();
                      })
                    }
                    className="h-8 px-3 rounded-full bg-[var(--color-card)] border border-[var(--color-border)] text-[12px] font-semibold cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Members & Role Management (Admin/Owner) */}
      {isAdmin && (
        <section className="rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-[18px] font-bold font-[family-name:var(--font-anton)] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#8B5CF6]" />
              Members & Roles ({community.members.length})
            </h2>

            <form onSubmit={handleInvite} className="flex items-center gap-2">
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-[var(--color-text-faint)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="Invite by email..."
                  className="h-9 pl-8 pr-3 rounded-full bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[12.5px]"
                />
              </div>
              <button
                type="submit"
                disabled={isPending}
                className="h-9 px-4 rounded-full bg-[#8B5CF6] text-white text-[12.5px] font-bold cursor-pointer"
              >
                Invite
              </button>
            </form>
          </div>

          <div className="space-y-2">
            {community.members.map((m) => (
              <div
                key={m.id}
                className="p-3.5 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="text-[14px] font-bold">{m.user.name}</div>
                  <div className="text-[12px] text-[var(--color-text-faint)]">
                    {m.user.studentProfile?.college || m.user.email}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {m.role === "OWNER" ? (
                    <span className="px-3 py-1 rounded-full bg-[var(--color-lime)]/15 text-[var(--color-lime)] text-[11.5px] font-bold">
                      OWNER
                    </span>
                  ) : (
                    <>
                      <select
                        value={m.role}
                        disabled={!isOwner && m.role === "ADMIN"}
                        onChange={(e) => {
                          const nextRole = e.target.value as Exclude<CommunityMemberRole, "OWNER">;
                          startTransition(async () => {
                            const res = await updateMemberRole(community.id, m.userId, nextRole);
                            if ("error" in res && res.error) toast.error(res.error);
                            else {
                              toast.success("Role updated.");
                              router.refresh();
                            }
                          });
                        }}
                        className="h-8 px-2.5 rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] text-[12px] font-semibold"
                      >
                        <option value="MEMBER">MEMBER</option>
                        <option value="MODERATOR">MODERATOR</option>
                        {isOwner && <option value="ADMIN">ADMIN</option>}
                      </select>

                      {isOwner && (
                        <button
                          type="button"
                          onClick={() =>
                            startTransition(async () => {
                              const res = await transferOwnership(community.id, m.userId);
                              if ("error" in res && res.error) toast.error(res.error);
                              else {
                                toast.success("Ownership transferred.");
                                router.refresh();
                              }
                            })
                          }
                          className="h-8 px-2.5 rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] text-[11.5px] font-semibold hover:border-[#8B5CF6] cursor-pointer"
                        >
                          Make Owner
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          startTransition(async () => {
                            const res = await removeCommunityMember(community.id, m.userId);
                            if ("error" in res && res.error) toast.error(res.error);
                            else {
                              toast.success("Member removed.");
                              router.refresh();
                            }
                          })
                        }
                        className="h-8 px-2.5 rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] text-[11.5px] text-[var(--color-coral)] cursor-pointer"
                      >
                        Remove
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Community Events Integration */}
      {canLinkCommunityEvents(viewerRole) && (
        <section
          id="events"
          className="rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)] p-6 space-y-4 scroll-mt-24"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[18px] font-bold font-[family-name:var(--font-anton)] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[var(--color-lime)]" />
                Associated CollegeEvent Listings
              </h2>
              <p className="text-[12.5px] text-[var(--color-text-muted)]">
                Link your existing events so students can discover and register with official CollegeEvent tickets.
              </p>
            </div>
          </div>

          {linkableEvents.length === 0 ? (
            <p className="text-[13.5px] text-[var(--color-text-faint)]">
              You have no events available to link yet. Create an event from the Organizer Console first.
            </p>
          ) : (
            <div className="space-y-2">
              {linkableEvents.map((ev) => {
                const linked = ev.communityId === community.id;
                return (
                  <div
                    key={ev.id}
                    className="p-3.5 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-[14px] font-bold">{ev.title}</div>
                      <div className="text-[12px] text-[var(--color-text-faint)]">
                        {formatEventDateShort(ev.date)} · {ev.status}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() =>
                        startTransition(async () => {
                          const res = await toggleCommunityEventLink(
                            community.id,
                            ev.id,
                            !linked
                          );
                          if ("error" in res && res.error) toast.error(res.error);
                          else {
                            toast.success(linked ? "Event unlinked." : "Event linked to community!");
                            router.refresh();
                          }
                        })
                      }
                      className={cn(
                        "h-9 px-4 rounded-full text-[12.5px] font-bold cursor-pointer",
                        linked
                          ? "bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-main)]"
                          : "bg-[var(--color-lime)] text-[#0B0B08]"
                      )}
                    >
                      {linked ? "Unlink" : "Link Event"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* General Settings Form (Admin/Owner) */}
      {isAdmin && (
        <form
          onSubmit={handleSaveGeneral}
          className="rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)] p-6 space-y-5"
        >
          <h2 className="text-[18px] font-bold font-[family-name:var(--font-anton)] flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#8B5CF6]" /> Community Information & Access
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12.5px] font-semibold mb-1">Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13.5px]"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-semibold mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13.5px]"
              >
                {COMMUNITY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12.5px] font-semibold mb-1">Type</label>
              <select
                value={communityType}
                onChange={(e) => setCommunityType(e.target.value as CommunityType)}
                className="w-full h-10 px-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13.5px]"
              >
                {Object.entries(COMMUNITY_TYPE_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12.5px] font-semibold mb-1">Visibility</label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as CommunityVisibility)}
                className="w-full h-10 px-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13.5px]"
              >
                {Object.entries(COMMUNITY_VISIBILITY_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-semibold mb-1">Description</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13.5px]"
            />
          </div>

          <div>
            <label className="block text-[12.5px] font-semibold mb-1">Mission</label>
            <textarea
              rows={2}
              value={mission}
              onChange={(e) => setMission(e.target.value)}
              className="w-full p-3 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13.5px]"
            />
          </div>

          <div>
            <label className="block text-[12.5px] font-semibold mb-1">Rules</label>
            <textarea
              rows={4}
              value={rules}
              onChange={(e) => setRules(e.target.value)}
              className="w-full p-3 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13.5px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              type="text"
              value={collegeName}
              onChange={(e) => setCollegeName(e.target.value)}
              placeholder="College Name"
              className="h-10 px-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13px]"
            />
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City"
              className="h-10 px-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13px]"
            />
            <input
              type="text"
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              placeholder="State"
              className="h-10 px-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-[12.5px] font-semibold">Logo</label>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[12.5px] font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Upload New Logo
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleUpload(e.target.files?.[0], "logo")}
                />
              </label>
            </div>
            <div className="space-y-2">
              <label className="block text-[12.5px] font-semibold">Cover Image</label>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[12.5px] font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Upload New Cover
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleUpload(e.target.files?.[0], "cover")}
                />
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="h-11 px-6 rounded-full bg-[var(--color-lime)] text-[#0B0B08] text-[13.5px] font-bold cursor-pointer"
          >
            {isPending ? "Saving..." : "Save Changes"}
          </button>
        </form>
      )}

      {/* Official Verification Request */}
      {isAdmin && !community.isVerified && (
        <form
          onSubmit={handleVerification}
          className="rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)] p-6 space-y-4"
        >
          <h2 className="text-[18px] font-bold font-[family-name:var(--font-anton)] flex items-center gap-2">
            <BadgeCheck className="w-4 h-4 text-[#8B5CF6]" /> Official Verification
          </h2>
          {latestVer ? (
            <p className="text-[13.5px] text-[var(--color-text-muted)]">
              Latest verification request status:{" "}
              <span className="font-bold text-[var(--color-butter)]">{latestVer.status}</span>
            </p>
          ) : null}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={verOrg}
              onChange={(e) => setVerOrg(e.target.value)}
              placeholder="Organization Name *"
              className="h-10 px-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13px]"
            />
            <input
              type="text"
              required
              value={verRole}
              onChange={(e) => setVerRole(e.target.value)}
              placeholder="Your Role *"
              className="h-10 px-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13px]"
            />
          </div>
          <input
            type="email"
            value={verEmail}
            onChange={(e) => setVerEmail(e.target.value)}
            placeholder="Official College Email"
            className="w-full h-10 px-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13px]"
          />
          <textarea
            rows={2}
            value={verNotes}
            onChange={(e) => setVerNotes(e.target.value)}
            placeholder="Supporting links or details for verification review"
            className="w-full p-3 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13px]"
          />
          <button
            type="submit"
            disabled={isPending}
            className="h-10 px-5 rounded-full bg-[#8B5CF6] text-white text-[13px] font-bold cursor-pointer"
          >
            Submit Verification Request
          </button>
        </form>
      )}

      {/* Danger Zone (Owner Only) */}
      {isOwner && (
        <section className="rounded-3xl bg-[var(--color-card)] border border-[var(--color-coral)]/40 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-[17px] font-bold text-[var(--color-coral)]">Delete Community</h2>
            <p className="text-[13px] text-[var(--color-text-muted)]">
              Permanently delete this community and all posts. Linked CollegeEvent events will remain intact.
            </p>
          </div>
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              if (!window.confirm(`Delete ${community.name} permanently?`)) return;
              startTransition(async () => {
                const res = await deleteCommunity(community.id);
                if ("error" in res && res.error) toast.error(res.error);
                else {
                  toast.success("Community deleted.");
                  router.push("/communities");
                }
              });
            }}
            className="h-10 px-5 rounded-full bg-[var(--color-coral)] text-white text-[13px] font-bold inline-flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" /> Delete Community
          </button>
        </section>
      )}
    </div>
  );
}

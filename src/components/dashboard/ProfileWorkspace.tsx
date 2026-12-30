"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Bookmark,
  Calendar,
  Camera,
  CheckCircle2,
  Loader2,
  LogOut,
  Settings,
  Ticket,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { uploadImage } from "@/lib/uploadImage";
import { updateStudentProfileImage } from "@/actions/profile";
import { ProfileForm } from "@/components/dashboard/ProfileForm";
import { RegistrationHistory } from "@/components/dashboard/RegistrationHistory";

interface ProfileWorkspaceProps {
  user: {
    name: string;
    email: string;
    emailVerified: boolean;
    image?: string | null;
  };
  profile: {
    college: string;
    branch: string;
    academicYear: string;
    bio?: string | null;
    phoneNumber?: string | null;
    gender?: string | null;
    studentId?: string | null;
    interests: string[];
    profileImage?: string | null;
  } | null;
  savedCount: number;
  registrations: Array<{
    id: string;
    status: string;
    registeredAt: Date | string;
    event: {
      title: string;
      slug: string;
      date: Date | string;
    };
    ticket: {
      id: string;
      ticketNumber: string;
    } | null;
  }>;
}

export function ProfileWorkspace({
  user,
  profile,
  savedCount,
  registrations,
}: ProfileWorkspaceProps) {
  const [mobileTab, setMobileTab] = useState<"details" | "activity">("details");
  const [uploadedAvatar, setUploadedAvatar] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const avatarUrl = uploadedAvatar ?? profile?.profileImage ?? user.image ?? null;
  const activeTicketsCount = registrations.filter((r) => r.status !== "CANCELLED" && r.ticket).length;

  const handleAvatarFile = async (file?: File) => {
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const url = await uploadImage(file, "profiles");
      const res = await updateStudentProfileImage(url);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      setUploadedAvatar(url);
      toast.success("Profile photo updated!");
    } catch (err) {
      toast.error((err as Error)?.message || "Could not upload photo.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  // Profile completeness score (4 key student signals)
  const completedFields = [
    Boolean(user.name?.trim()),
    Boolean(profile?.college?.trim() && profile?.branch?.trim() && profile?.academicYear?.trim()),
    Boolean(profile?.gender?.trim()),
    Boolean(profile?.phoneNumber?.trim()),
  ].filter(Boolean).length;
  const completeness = Math.round((completedFields / 4) * 100);

  const handleLogout = async () => {
    await authClient.signOut();
    window.location.replace("/");
  };

  return (
    <div className="space-y-6">
      {/* Top Student Identity Pass Card */}
      <section className="rounded-[24px] border border-border bg-card p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0">
              <div className="relative w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl overflow-hidden bg-bg-elevated border border-border-bright flex items-center justify-center">
                {avatarUrl ? (
                  <Image
                    src={avatarUrl}
                    alt={user.name}
                    fill
                    sizes="72px"
                    className="object-cover"
                  />
                ) : (
                  <span className="font-anton text-2xl text-[var(--color-lime)]">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => avatarInputRef.current?.click()}
                aria-label="Upload profile photo"
                title="Upload profile photo (512 × 512 px recommended)"
                className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-[var(--color-lime)] text-white border-2 border-card flex items-center justify-center shadow-sm hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-60"
              >
                {uploadingPhoto ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
              </button>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                aria-label="Profile photo file"
                onChange={(e) => {
                  void handleAvatarFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold font-[family-name:var(--font-archivo)] text-text-main truncate">
                  {user.name}
                </h1>
                {user.emailVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-500">
                    <CheckCircle2 className="w-3 h-3" /> Verified
                  </span>
                )}
              </div>

              <p className="text-xs sm:text-[13px] text-text-faint truncate mt-0.5">
                {user.email}
              </p>

              {profile?.college && (
                <p className="text-xs sm:text-[13px] font-medium text-text-muted mt-1.5 line-clamp-1">
                  {profile.college}
                  {profile.branch ? ` · ${profile.branch}` : ""}
                  {profile.academicYear ? ` (${profile.academicYear})` : ""}
                </p>
              )}
            </div>
          </div>

          {/* Profile Completion Meter */}
          <div className="sm:w-56 shrink-0 rounded-2xl border border-border bg-bg-elevated px-4 py-3">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-text-muted">Profile strength</span>
              <span className="font-bold text-text-main tabular-nums">{completeness}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-card overflow-hidden border border-border/60">
              <div
                className="h-full rounded-full bg-[var(--color-lime)] transition-all duration-300"
                style={{ width: `${completeness}%` }}
              />
            </div>
            <p className="text-[11px] text-text-faint mt-1.5">
              {completeness === 100
                ? "Ready for 1-tap event registration"
                : "Add phone number for 1-tap signups"}
            </p>
          </div>
        </div>

        {/* Quick Account Actions Strip (especially helpful on Mobile without opening the drawer) */}
        <div className="mt-5 pt-4 border-t border-border/70 flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/tickets"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-bg-elevated px-3 py-1.5 text-xs font-semibold text-text-main hover:border-border-bright transition-colors"
          >
            <Ticket className="w-3.5 h-3.5 text-[var(--color-lime)]" />
            Tickets ({activeTicketsCount})
          </Link>
          <Link
            href="/dashboard/saved"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-bg-elevated px-3 py-1.5 text-xs font-semibold text-text-main hover:border-border-bright transition-colors"
          >
            <Bookmark className="w-3.5 h-3.5 text-[var(--color-lime)]" />
            Saved ({savedCount})
          </Link>
          <Link
            href="/dashboard/events"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-bg-elevated px-3 py-1.5 text-xs font-semibold text-text-main hover:border-border-bright transition-colors"
          >
            <Calendar className="w-3.5 h-3.5 text-text-faint" />
            My Events
          </Link>
          <Link
            href="/dashboard/settings"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-bg-elevated px-3 py-1.5 text-xs font-semibold text-text-main hover:border-border-bright transition-colors"
          >
            <Settings className="w-3.5 h-3.5 text-text-faint" />
            Settings
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/15 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </section>

      {/* Mobile Tab Switcher: Edit Profile vs Activity & Tickets */}
      <div className="lg:hidden grid grid-cols-2 gap-1.5 p-1 rounded-2xl border border-border bg-card">
        <button
          type="button"
          onClick={() => setMobileTab("details")}
          aria-pressed={mobileTab === "details"}
          className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
            mobileTab === "details"
              ? "bg-[var(--color-lime)] text-[#0B0B08]"
              : "text-text-muted hover:text-text-main"
          }`}
        >
          <UserIcon className="w-3.5 h-3.5" />
          Profile Details
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("activity")}
          aria-pressed={mobileTab === "activity"}
          className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
            mobileTab === "activity"
              ? "bg-[var(--color-lime)] text-[#0B0B08]"
              : "text-text-muted hover:text-text-main"
          }`}
        >
          <Ticket className="w-3.5 h-3.5" />
          Tickets &amp; Activity ({registrations.length})
        </button>
      </div>

      {/* Main Responsive Two-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-6 items-start">
        <div className={mobileTab === "details" ? "block" : "hidden lg:block"}>
          <ProfileForm
            accountEmail={user.email}
            emailVerified={user.emailVerified}
            initialData={
              profile
                ? {
                    name: user.name,
                    college: profile.college,
                    branch: profile.branch,
                    academicYear: profile.academicYear,
                    bio: profile.bio ?? "",
                    phoneNumber: profile.phoneNumber ?? "",
                    gender: profile.gender ?? "",
                    studentId: profile.studentId ?? "",
                    interests: profile.interests,
                    profileImage: profile.profileImage ?? "",
                  }
                : undefined
            }
          />
        </div>

        <div className={`${mobileTab === "activity" ? "block" : "hidden lg:block"} lg:sticky lg:top-8`}>
          <RegistrationHistory savedCount={savedCount} registrations={registrations} />
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Lock,
  KeyRound,
  Loader2,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { updateStudentPasswordAction } from "@/actions/profile";

interface StudentSettingsClientProps {
  user: {
    id: string;
    name: string;
    email: string;
    image?: string | null;
  };
  profile?: {
    college: string;
    branch: string;
    academicYear: string;
    phoneNumber?: string | null;
    phoneVerified: boolean;
  } | null;
}

export function StudentSettingsClient({ user }: StudentSettingsClientProps) {
  // Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newPassword || newPassword.length < 8) {
      toast.error("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match.");
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const res = await updateStudentPasswordAction(currentPassword, newPassword);
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success("Password updated successfully!");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch (err) {
      toast.error((err as Error)?.message || "Failed to update password.");
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  return (
    <div className="space-y-8 font-archivo">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold font-anton uppercase tracking-wider text-white">
          Account Settings & Security
        </h1>
        <p className="text-sm text-white/40 mt-1">
          Manage your password and account security for {user.email}.
        </p>
      </div>

      <div className="max-w-2xl space-y-6">
        {/* Password Update */}
        <div className="rounded-2xl border border-white/10 bg-[#121212]/40 p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[var(--color-cobalt)]/10 border border-[var(--color-cobalt)]/30 flex items-center justify-center text-[var(--color-cobalt)]">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white uppercase tracking-wider">
                  Password & Security
                </h3>
                <p className="text-xs text-white/40">Update your account login credentials</p>
              </div>
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-white/60 mb-1.5">
                  Current Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#181818] border border-white/10 text-white text-sm outline-none focus:border-[var(--color-lime)]/50 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-white/60 mb-1.5">
                    New Password
                  </label>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 8 characters"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#181818] border border-white/10 text-white text-sm outline-none focus:border-[var(--color-lime)]/50 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-white/60 mb-1.5">
                    Confirm New Password
                  </label>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#181818] border border-white/10 text-white text-sm outline-none focus:border-[var(--color-lime)]/50 transition-colors"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={isUpdatingPassword}
                  className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-white font-bold text-xs flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
                >
                  {isUpdatingPassword ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Updating...
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-3.5 h-3.5 text-[var(--color-lime)]" /> Update Password
                    </>
                  )}
                </button>
              </div>
            </form>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#121212]/40 px-5 py-4 text-xs">
          <span className="text-white/50">
            Want to update your name, college, branch, or photo?
          </span>
          <Link
            href="/dashboard/profile"
            className="inline-flex items-center gap-1.5 font-bold text-[var(--color-lime)] hover:underline whitespace-nowrap"
          >
            Edit profile <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

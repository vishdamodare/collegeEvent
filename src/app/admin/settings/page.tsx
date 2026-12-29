"use client";

import { useState, useEffect } from "react";
import { 
  ShieldAlert, 
  UserPlus, 
  Settings, 
  Trash2, 
  Lock, 
  Bell, 
  Mail, 
  Shield 
} from "lucide-react";
import { toast } from "sonner";
import {
  getOrganizerProfile,
  updateNotificationPrefs,
  changeAdminPassword,
  getTeamMembers,
  addTeamMember,
  removeTeamMember,
  resendTeamInvite,
  requestAccountDeletion,
  getCollegeAccessRequests,
  reviewCollegeAccessRequest,
  type CollegeAccessRequestItem,
} from "@/actions/admin";
import { ROLE_LABEL, ROLE_SUMMARY, type TeamLevel } from "@/lib/teamAccess";

type Member = { id: string; name: string; email: string; role: string; status: string };

export default function SettingsPage() {
  const [team, setTeam] = useState<Member[]>([]);
  const [accessRequests, setAccessRequests] = useState<CollegeAccessRequestItem[]>([]);
  const [requestRoles, setRequestRoles] = useState<Record<string, "ADMIN" | "EDITOR" | "VIEWER">>({});
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  // Start from the most restrictive view; the server tells us what this person may do
  const [access, setAccess] = useState<{ level: TeamLevel; canManage: boolean; college: string; loaded: boolean }>({ level: "VIEWER", canManage: false, college: "", loaded: false });
  const [inviting, setInviting] = useState(false);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [weeklyDigest, setWeeklyDigest] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [newMemberRole, setNewMemberRole] = useState<"ADMIN" | "EDITOR" | "VIEWER">("EDITOR");
  const [collegeName, setCollegeName] = useState("college");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [deletionRequested, setDeletionRequested] = useState(false);

  const loadTeam = () =>
    getTeamMembers()
      .then(({ owner, members, level, canManage, college }) => {
        setAccess({ level: level as TeamLevel, canManage, college, loaded: true });
        setTeam([
          { id: "owner", name: owner.name, email: owner.email, role: "OWNER", status: "ACTIVE" },
          ...members.map((m) => ({ ...m, name: m.email.split("@")[0] })),
        ]);
        if (canManage) {
          getCollegeAccessRequests()
            .then((r) => setAccessRequests(r.requests))
            .catch(() => {});
        }
      })
      .catch(() => {});

  const handleReviewRequest = async (userId: string, decision: "APPROVED" | "REJECTED") => {
    setReviewingId(userId);
    const role = requestRoles[userId] ?? "EDITOR";
    const res = await reviewCollegeAccessRequest(userId, decision, role);
    setReviewingId(null);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(decision === "APPROVED" ? "Access request approved." : "Access request rejected.");
    loadTeam();
  };

  useEffect(() => {
    getOrganizerProfile()
      .then((res) => {
        if (res?.college) setCollegeName(res.college);
        setEmailAlerts(res.emailAlerts);
        setWeeklyDigest(res.weeklyDigest);
        setDeletionRequested(!!res.deletionRequestedAt);
      })
      .catch(() => {});
    loadTeam();
  }, []);

  const savePrefs = async (prefs: { emailAlerts: boolean; weeklyDigest: boolean }) => {
    setEmailAlerts(prefs.emailAlerts);
    setWeeklyDigest(prefs.weeklyDigest);
    const res = await updateNotificationPrefs(prefs);
    if (res.error) toast.error(res.error);
    else toast.success("Notification preferences saved");
  };

  const handleChangePassword = async () => {
    const res = await changeAdminPassword(currentPassword, newPassword);
    if (res.error) return toast.error(res.error);
    toast.success("Password updated");
    setCurrentPassword("");
    setNewPassword("");
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberEmail || inviting) return;
    setInviting(true);
    try {
      const res = await addTeamMember(newMemberEmail, newMemberRole);
      if (res.error) return toast.error(res.error);
      toast.success(`Invitation emailed to ${newMemberEmail}. They get access once they accept.`);
      setNewMemberEmail("");
      loadTeam();
    } finally {
      setInviting(false);
    }
  };

  const handleResend = async (id: string, email: string) => {
    const res = await resendTeamInvite(id);
    if (res.error) return toast.error(res.error);
    toast.success(`Invitation sent again to ${email}`);
  };

  const handleRemoveMember = async (id: string) => {
    if (!confirm("Are you sure you want to remove this team member?")) return;
    const res = await removeTeamMember(id);
    if (res.error) return toast.error(res.error);
    setTeam(team.filter((m) => m.id !== id));
  };

  return (
    <div className="space-y-8 font-archivo">
      {/* Header */}
      <div>
        <h1 className="text-[28px] font-anton uppercase tracking-wider text-white">Settings</h1>
        <p className="text-[13px] text-white/40">Notifications, password and your team.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Col: Security & Notification Controls */}
        <div className="lg:col-span-2 space-y-6">
          {/* Notification toggles (the owner's own preferences) */}
          {access.level === "OWNER" && (
          <div className="rounded-2xl border border-white/10 bg-[#121212]/40 p-6 space-y-4">
            <h3 className="text-[16px] font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Bell className="w-5 h-5 text-[var(--color-lime)]" /> Notification Preferences
            </h3>
            <div className="space-y-4 pt-2">
              <label className="flex items-center justify-between p-3.5 rounded-xl bg-white/5 border border-white/5 cursor-pointer">
                <div>
                  <p className="text-[13px] font-bold text-white">Email Alerts</p>
                  <span className="text-[11px] text-white/40 block mt-0.5">Receive immediate emails on student registrations.</span>
                </div>
                <input 
                  type="checkbox" 
                  checked={emailAlerts}
                  onChange={(e) => savePrefs({ emailAlerts: e.target.checked, weeklyDigest })}
                  className="rounded border-gray-600 bg-gray-800 text-[var(--color-lime)] focus:ring-[var(--color-lime)] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 rounded-xl bg-white/5 border border-white/5 cursor-pointer">
                <div>
                  <p className="text-[13px] font-bold text-white">Weekly Performance Digest</p>
                  <span className="text-[11px] text-white/40 block mt-0.5">Summary of weekly revenues, attendance, and chart reports.</span>
                </div>
                <input 
                  type="checkbox" 
                  checked={weeklyDigest}
                  onChange={(e) => savePrefs({ emailAlerts, weeklyDigest: e.target.checked })}
                  className="rounded border-gray-600 bg-gray-800 text-[var(--color-lime)] focus:ring-[var(--color-lime)] cursor-pointer"
                />
              </label>
            </div>
          </div>

          )}

          {/* Change Password Panel */}
          <div className="rounded-2xl border border-white/10 bg-[#121212]/40 p-6 space-y-4">
            <h3 className="text-[16px] font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Lock className="w-5 h-5 text-[var(--color-lime)]" /> Security Credentials
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-[12px] font-bold mb-2 text-white/60">Current Password</label>
                <input 
                  type="password" 
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#141414] border border-white/5 text-white text-[13px] outline-none" 
                  placeholder="••••••••"
                />
              </div>
              <div>
                <label className="block text-[12px] font-bold mb-2 text-white/60">New Password</label>
                <input 
                  type="password" 
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#141414] border border-white/5 text-white text-[13px] outline-none" 
                  placeholder="Minimum 8 characters"
                />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button 
                onClick={handleChangePassword}
                className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-white text-[12px] font-bold cursor-pointer transition-colors"
              >
                Change Password
              </button>
            </div>
          </div>

          {/* Danger Zone (owner only) */}
          {access.level === "OWNER" && (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6 space-y-4">
            <h3 className="text-[16px] font-bold text-red-400 uppercase tracking-wider flex items-center gap-2">
              <ShieldAlert className="w-5 h-5" /> Danger Zone
            </h3>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h4 className="text-[13px] font-bold text-white">Delete Organizer Account</h4>
                <p className="text-[11px] text-white/55 mt-1">Permanently remove your {collegeName} organizer access and cancel all active fests.</p>
              </div>
              <button 
                disabled={deletionRequested}
                onClick={async () => {
                  if (!confirm("CRITICAL WARNING: This will permanently delete your organizer profile. Are you sure?")) return;
                  const res = await requestAccountDeletion();
                  if (res.error) return toast.error(res.error);
                  setDeletionRequested(true);
                  toast.success("Account deletion request submitted to CampusEvents admin.");
                }}
                className="px-4 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/25 border border-red-500/20 text-red-400 font-bold text-[12.5px] cursor-pointer transition-colors whitespace-nowrap"
              >
                {deletionRequested ? "Deletion Requested" : "Request Deletion"}
              </button>
            </div>
          </div>
          )}
        </div>

        {/* Right Col: Team Members & invites */}
        <div className="space-y-6">
          {!access.loaded ? (
            <div role="status" className="rounded-2xl border border-white/10 bg-[#121212]/40 p-6 text-[13px] text-white/40">Loading your access…</div>
          ) : !access.canManage ? (
            <div className="rounded-2xl border border-white/10 bg-[#121212]/40 p-6 space-y-3">
              <h3 className="text-[16px] font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Shield className="w-5 h-5 text-[var(--color-lime)]" /> Your access
              </h3>
              <p className="text-[13px] text-white/70">
                {access.level === "OWNER" ? "Owner" : ROLE_LABEL[access.level]}
                {access.college ? <> at <strong className="text-white">{access.college}</strong></> : null}
              </p>
              {access.level !== "OWNER" && access.level !== "ADMIN" && (
                <p className="text-[12px] leading-relaxed text-white/45">{ROLE_SUMMARY[access.level as "EDITOR" | "VIEWER"]}</p>
              )}
              <p className="text-[12px] text-white/35">Only the owner and team admins can invite or remove people.</p>
            </div>
          ) : (
          <div className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-[#121212]/40 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[16px] font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-[var(--color-lime)]" /> College Access Requests
              </h3>
              {accessRequests.filter((r) => r.status === "PENDING").length > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                  {accessRequests.filter((r) => r.status === "PENDING").length} pending
                </span>
              )}
            </div>
            <p className="text-[12px] text-white/45">
              People who signed up and requested to join {access.college || "your college"} are routed here for your approval.
            </p>
            {accessRequests.length === 0 ? (
              <p className="text-[12.5px] text-white/35 py-3">No join requests yet.</p>
            ) : (
              <div className="space-y-3">
                {accessRequests.map((req) => (
                  <div key={req.userId} className="rounded-xl border border-white/10 bg-[#141414] p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-white truncate">{req.name}</p>
                        <p className="text-[11px] text-white/45 font-mono break-all">{req.email}</p>
                        <p className="text-[11.5px] text-white/60 mt-1">
                          {req.department} · {req.position}{req.phone ? ` · ${req.phone}` : ""}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          req.status === "APPROVED"
                            ? "bg-green-500/10 text-green-400"
                            : req.status === "REJECTED"
                              ? "bg-red-500/10 text-red-400"
                              : "bg-amber-500/10 text-amber-400"
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>
                    {req.status === "PENDING" && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <select
                          aria-label={`Access role for ${req.name}`}
                          value={requestRoles[req.userId] ?? "EDITOR"}
                          onChange={(e) =>
                            setRequestRoles((prev) => ({
                              ...prev,
                              [req.userId]: e.target.value as "ADMIN" | "EDITOR" | "VIEWER",
                            }))
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-[#1A1A1A] border border-white/10 text-white/80 text-[11.5px] outline-none cursor-pointer"
                        >
                          <option value="ADMIN">Admin</option>
                          <option value="EDITOR">Editor</option>
                          <option value="VIEWER">Viewer</option>
                        </select>
                        <button
                          type="button"
                          disabled={reviewingId === req.userId}
                          onClick={() => handleReviewRequest(req.userId, "APPROVED")}
                          className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[11.5px] font-bold hover:bg-emerald-500/30 cursor-pointer disabled:opacity-50"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={reviewingId === req.userId}
                          onClick={() => handleReviewRequest(req.userId, "REJECTED")}
                          className="px-3 py-1.5 rounded-lg bg-red-500/15 border border-red-500/25 text-red-300 text-[11.5px] font-bold hover:bg-red-500/25 cursor-pointer disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#121212]/40 p-6 space-y-6">
            <h3 className="text-[16px] font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Shield className="w-5 h-5 text-[var(--color-lime)]" /> Team Members
            </h3>

            {/* Invite Form */}
            <form onSubmit={handleAddMember} className="space-y-3">
              <div>
                <label htmlFor="invite-email" className="block text-[11px] font-bold mb-1.5 text-white/50">Invite Email Address</label>
                <input
                  id="invite-email"
                  type="email"
                  placeholder="co-lead@college.edu"
                  value={newMemberEmail}
                  onChange={(e) => setNewMemberEmail(e.target.value)}
                  className="w-full px-4.5 py-2.5 rounded-xl bg-[#141414] border border-white/5 text-white text-[12.5px] outline-none"
                />
              </div>
              <div>
                <label htmlFor="invite-role" className="block text-[11px] font-bold mb-1.5 text-white/50">Access Role</label>
                <select
                  id="invite-role"
                  value={newMemberRole}
                  onChange={(e) => setNewMemberRole(e.target.value as typeof newMemberRole)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#141414] border border-white/5 text-white/70 text-[12.5px] outline-none cursor-pointer"
                >
                  <option value="ADMIN">Admin (Full Edit + Team)</option>
                  <option value="EDITOR">Editor (Edit Fests only)</option>
                  <option value="VIEWER">Viewer (Reports only)</option>
                </select>
                <p className="mt-1.5 text-[11px] leading-relaxed text-white/40">{ROLE_SUMMARY[newMemberRole]}</p>
              </div>
              <button
                type="submit"
                disabled={inviting || !newMemberEmail}
                className="w-full py-2.5 rounded-xl bg-[var(--color-lime)] hover:bg-[var(--color-lime)]/90 text-[#0b0b0b] font-bold text-[12.5px] flex items-center justify-center gap-1.5 cursor-pointer transition-all disabled:opacity-60"
              >
                <UserPlus className="w-4 h-4" /> {inviting ? "Sending…" : "Send Invite"}
              </button>
              <p className="text-[11px] text-white/35">We email them a link. They get access only after they accept it.</p>
            </form>

            <div className="h-[1px] bg-white/5"></div>

            {/* Member List */}
            <div className="space-y-3.5">
              {team.map((member) => (
                <div key={member.id} className="flex justify-between items-center gap-3 pb-3 border-b border-white/5 last:border-0 last:pb-0">
                  <div className="min-w-0">
                    <h4 className="text-[12.5px] font-bold text-white leading-none">{member.name}</h4>
                    <span className="text-[10px] text-white/40 mt-1 block font-mono break-all">{member.email}</span>
                    <span className={`text-[9px] font-bold uppercase rounded px-1.5 py-0.25 mt-1.5 inline-block ${
                      member.status === "ACTIVE" ? "bg-green-500/10 text-green-400" : "bg-orange-500/10 text-orange-400"
                    }`}>
                      {member.status === "ACTIVE" ? "active" : "invite sent"}
                    </span>
                    {member.status === "PENDING" && (
                      <button onClick={() => handleResend(member.id, member.email)} className="ml-2 text-[10px] font-semibold text-[var(--color-lime)] hover:underline cursor-pointer">
                        Resend
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[11px] font-bold text-white/55 font-mono">{member.role}</span>
                    {member.role !== "OWNER" && (
                      <button
                        onClick={() => handleRemoveMember(member.id)}
                        aria-label={`Remove ${member.email}`}
                        className="p-1 rounded text-white/30 hover:text-red-400 hover:bg-red-500/10 transition-all cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
          </div>
          )}
        </div>
      </div>
    </div>
  );
}

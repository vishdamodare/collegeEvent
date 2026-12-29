"use server";

import { getAdminUser } from "@/lib/admin-auth";

export type ApprovalStatus = "APPROVED" | "PENDING" | "REJECTED" | "BLOCKED" | "SIGNED_OUT" | "NOT_ORGANIZER";

/**
 * The signed-in organizer's approval status, read from the database every call (not the session cookie cache),
 * so the pending-approval page can notice the moment a super admin approves. Mirrors the rule in admin/layout.tsx.
 */
export async function getMyApprovalStatus(): Promise<{
  status: ApprovalStatus;
  approvalTarget?: "SUPER_ADMIN" | "COLLEGE_ADMIN";
  college?: string;
}> {
  const { session, user } = await getAdminUser();
  if (!session?.user || !user) return { status: "SIGNED_OUT" };
  if (user.role === "SUPER_ADMIN") return { status: "APPROVED" };
  if (user.role !== "ORGANIZER") return { status: "NOT_ORGANIZER" };
  const s = user.organizerProfile?.verificationStatus;
  const approvalTarget =
    user.organizerProfile?.approvalTarget === "COLLEGE_ADMIN" ? "COLLEGE_ADMIN" : "SUPER_ADMIN";
  return {
    status: s === "APPROVED" || s === "REJECTED" || s === "BLOCKED" ? s : "PENDING",
    approvalTarget,
    college: user.organizerProfile?.college,
  };
}

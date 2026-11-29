import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";

// Team-invite links carry a random token. Only its HMAC is stored (in the Better Auth `Verification` table, which needs no migration),
// so a database leak can't be turned into working links. A link works for 7 days and for one acceptance.
const TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const RESEND_AFTER_MS = 30 * 1000;

const idOf = (memberId: string) => `team-invite:${memberId}`;
const digest = (memberId: string, token: string) =>
  createHmac("sha256", process.env.BETTER_AUTH_SECRET ?? "").update(`${idOf(memberId)}:${token}`).digest("hex");

/** Replaces any earlier link for this invite and returns the new token. */
export async function createInviteToken(memberId: string) {
  const token = randomBytes(24).toString("base64url");
  await prisma.verification.deleteMany({ where: { identifier: idOf(memberId) } });
  await prisma.verification.create({ data: { identifier: idOf(memberId), value: digest(memberId, token), expiresAt: new Date(Date.now() + TTL_MS) } });
  return token;
}

/** Seconds the owner must still wait before sending this invite again (0 = allowed). */
export async function resendWaitSeconds(memberId: string) {
  const row = await prisma.verification.findFirst({ where: { identifier: idOf(memberId) }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
  if (!row) return 0;
  return Math.max(0, Math.ceil((RESEND_AFTER_MS - (Date.now() - row.createdAt.getTime())) / 1000));
}

/** True only for a real, unexpired token of this invite. */
export async function inviteTokenIsValid(memberId: string, token: string) {
  if (!memberId || !token || token.length > 200) return false;
  const row = await prisma.verification.findFirst({ where: { identifier: idOf(memberId) }, orderBy: { createdAt: "desc" } });
  if (!row || row.expiresAt < new Date()) return false;
  const a = Buffer.from(digest(memberId, token), "hex");
  const b = Buffer.from(row.value, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function deleteInviteToken(memberId: string) {
  await prisma.verification.deleteMany({ where: { identifier: idOf(memberId) } });
}

/** What the accept page may show: only for a valid link to a still-pending invitation of a still-approved organizer. */
export async function loadInvite(memberId: string, token: string) {
  if (!(await inviteTokenIsValid(memberId, token))) return null;
  const m = await prisma.organizerTeamMember.findUnique({
    where: { id: memberId },
    include: { organizer: { select: { name: true, organizerProfile: { select: { college: true, verificationStatus: true } } } } },
  });
  if (!m || m.status !== "PENDING" || m.organizer.organizerProfile?.verificationStatus !== "APPROVED") return null;
  return { id: m.id, email: m.email, role: m.role, inviter: m.organizer.name, college: m.organizer.organizerProfile.college };
}

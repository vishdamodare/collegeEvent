"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteInviteToken, loadInvite } from "@/lib/teamInvite";

const GONE = "This invitation link is no longer valid. Ask the person who invited you to send a new one.";

/** Marks the invitation accepted. Only one concurrent request can win the PENDING -> ACTIVE flip, so a link is used once. */
async function activate(memberId: string, userId: string) {
  const claimed = await prisma.organizerTeamMember.updateMany({ where: { id: memberId, status: "PENDING" }, data: { status: "ACTIVE" } });
  if (claimed.count !== 1) return false;
  // Holding the emailed link proves they own this mailbox
  await prisma.user.update({ where: { id: userId }, data: { emailVerified: true } });
  await deleteInviteToken(memberId);
  return true;
}

/** For someone already signed in: accept as the account whose email the invitation was sent to. */
export async function acceptTeamInvite(memberId: string, token: string) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user) return { success: false, error: "Please log in first." };
    const invite = await loadInvite(memberId, token);
    if (!invite) return { success: false, error: GONE };
    if (invite.email.toLowerCase() !== session.user.email.toLowerCase()) {
      return { success: false, error: `This invitation is for ${invite.email}. You're signed in as a different account.` };
    }
    const me = await prisma.user.findUnique({ where: { id: session.user.id }, select: { role: true } });
    if (!me || me.role === "ORGANIZER" || me.role === "SUPER_ADMIN") {
      return { success: false, error: "You already have an organizer account, so you can't join a team." };
    }
    if (!(await activate(memberId, session.user.id))) return { success: false, error: GONE };
    return { success: true };
  } catch (err) {
    console.error("acceptTeamInvite failed:", err);
    return { success: false, error: "Something went wrong. Please try again." };
  }
}

const accountSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(100),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

/** For someone with no account yet: create it for the invited email and accept in one step. */
export async function createAccountAndAcceptInvite(memberId: string, token: string, name: string, password: string) {
  const parsed = accountSchema.safeParse({ name, password });
  if (!parsed.success) return { success: false, error: parsed.error.issues[0].message };
  try {
    const invite = await loadInvite(memberId, token);
    if (!invite) return { success: false, error: GONE };
    const email = invite.email.toLowerCase();
    const existing = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } }, select: { id: true } });
    if (existing) return { success: false, error: "An account with this email already exists. Log in to accept the invitation." };

    const result = await auth.api.signUpEmail({ body: { email, password: parsed.data.password, name: parsed.data.name } });
    if (!result?.user) return { success: false, error: "Could not create your account. Please try again." };
    try {
      await prisma.user.update({ where: { id: result.user.id }, data: { provider: "credentials", providerId: email } });
      if (!(await activate(memberId, result.user.id))) throw new Error("invite already used");
    } catch (inner) {
      await prisma.user.delete({ where: { id: result.user.id } }).catch(() => {}); // no half-created account
      console.error("createAccountAndAcceptInvite rolled back:", inner);
      return { success: false, error: GONE };
    }
    return { success: true, email };
  } catch (err) {
    console.error("createAccountAndAcceptInvite failed:", err);
    return { success: false, error: (err as { body?: { message?: string } })?.body?.message || "Something went wrong. Please try again." };
  }
}

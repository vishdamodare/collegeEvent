import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendLoginWelcomeEmail, sendWelcomeEmail } from "@/lib/email";

const NEW_USER_TTL_MS = 60_000;
const NEW_SIGNUP_GRACE_MS = 2 * 60_000;
export const LOGIN_EMAIL_COOLDOWN_MS = 6 * 60 * 60 * 1000; // 6 hours between login welcome emails per user
const SESSION_DEDUP_TTL_MS = 10 * 60_000;
const newlyCreatedUserIds = new Set<string>();
const processedLoginSessionIds = new Set<string>();

/**
 * Marks a user ID as freshly created in this server process so the subsequent `account.create`
 * hook in Better Auth's `createOAuthUser` transaction can distinguish a brand-new Google signup
 * from an existing user linking Google.
 */
export function markUserNewlyCreated(userId: string) {
  newlyCreatedUserIds.add(userId);
  const timer = setTimeout(() => newlyCreatedUserIds.delete(userId), NEW_USER_TTL_MS);
  if (typeof timer.unref === "function") timer.unref();
}

/** Consumes the newly-created flag for a user ID (returns true once per creation). */
export function consumeNewlyCreatedUser(userId: string): boolean {
  return newlyCreatedUserIds.delete(userId);
}

/**
 * Runs an async task after the Next.js HTTP response is flushed so email latency or errors
 * never block OAuth redirects or sign-up responses. Falls back to detached execution outside
 * a Next.js request context (e.g. unit/integration scripts).
 */
export function scheduleWelcomeEmailTask(task: () => Promise<void>) {
  const safeTask = async () => {
    try {
      await task();
    } catch (error) {
      console.error("[welcome-email] Unhandled background error:", error);
    }
  };

  try {
    after(safeTask);
  } catch {
    void safeTask();
  }
}

function formatError(err: unknown): string {
  if (!err) return "Unknown error";
  if (typeof err === "string") return err.slice(0, 500);
  if (err instanceof Error) return err.message.slice(0, 500);
  try {
    return JSON.stringify(err).slice(0, 500);
  } catch {
    return String(err).slice(0, 500);
  }
}

/**
 * Atomically claims `welcomeEmailStatus` (NULL -> PENDING) on the user record and dispatches
 * the welcome email once. Never throws and guarantees at-most-once delivery per user.
 */
export async function claimAndSendWelcomeEmail(
  userId: string
): Promise<{ sent: boolean; reason?: string }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      welcomeEmailStatus: true,
    },
  });

  if (!user || !user.email) {
    console.warn(`[welcome-email] Skipped: user or email missing (userId=${userId})`);
    return { sent: false, reason: "missing_user_or_email" };
  }

  // Atomic idempotency guard: only one concurrent caller can transition NULL -> PENDING.
  const claimed = await prisma.user.updateMany({
    where: {
      id: user.id,
      welcomeEmailStatus: null,
    },
    data: {
      welcomeEmailStatus: "PENDING",
      welcomeEmailError: null,
    },
  });

  if (claimed.count !== 1) {
    console.info(
      `[welcome-email] Skipped duplicate send for user=${user.id} (status=${user.welcomeEmailStatus})`
    );
    return { sent: false, reason: "already_claimed" };
  }

  try {
    const result = await sendWelcomeEmail(user.email, user.name);
    if (result.success) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          welcomeEmailStatus: "SENT",
          welcomeEmailSentAt: new Date(),
          welcomeEmailError: null,
        },
      });
      console.info(`[welcome-email] Delivered welcome email to ${user.email} (user=${user.id})`);
      return { sent: true };
    }

    const reason = formatError(result.error);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        welcomeEmailStatus: "FAILED",
        welcomeEmailError: reason,
      },
    });
    console.error(`[welcome-email] Delivery failed for ${user.email} (user=${user.id}): ${reason}`);
    return { sent: false, reason: "provider_failed" };
  } catch (error) {
    const reason = formatError(error);
    await prisma.user
      .update({
        where: { id: user.id },
        data: {
          welcomeEmailStatus: "FAILED",
          welcomeEmailError: reason,
        },
      })
      .catch((dbErr) =>
        console.error(`[welcome-email] Failed to persist error state for user=${user.id}:`, dbErr)
      );
    console.error(`[welcome-email] Unexpected send error for ${user.email} (user=${user.id}):`, error);
    return { sent: false, reason: "unexpected_error" };
  }
}

/**
 * Evaluates a newly created Better Auth `Account` and sends a welcome email ONLY if it belongs
 * to a newly registered Google OAuth user (never on existing-user login or Google account linking).
 */
export async function handleNewGoogleAccountWelcomeEmail(
  account: { userId: string; providerId: string },
  wasCreatedInThisFlow: boolean
): Promise<{ sent: boolean; reason?: string }> {
  if (account.providerId !== "google") {
    return { sent: false, reason: "not_google_provider" };
  }

  const user = await prisma.user.findUnique({
    where: { id: account.userId },
    select: {
      id: true,
      role: true,
      createdAt: true,
      welcomeEmailStatus: true,
      accounts: { select: { providerId: true } },
      organizerProfile: { select: { id: true } },
    },
  });

  if (!user) {
    return { sent: false, reason: "user_not_found" };
  }

  if (user.welcomeEmailStatus !== null) {
    console.info(
      `[welcome-email] Skipped Google signup email for user=${user.id} (status=${user.welcomeEmailStatus})`
    );
    return { sent: false, reason: "already_processed" };
  }

  const hasOnlyGoogleAccount =
    user.accounts.length === 1 && user.accounts[0]?.providerId === "google";
  const createdRecently = Date.now() - user.createdAt.getTime() < 30_000;
  const isNewGoogleStudent =
    user.role === "STUDENT" &&
    !user.organizerProfile &&
    hasOnlyGoogleAccount &&
    (wasCreatedInThisFlow || createdRecently);

  if (!isNewGoogleStudent) {
    console.info(
      `[welcome-email] Skipped existing/linked user=${user.id} (accounts=${user.accounts.length}, role=${user.role}, newInFlow=${wasCreatedInThisFlow})`
    );
    return { sent: false, reason: "existing_or_linked_user" };
  }

  return claimAndSendWelcomeEmail(user.id);
}

/**
 * Sends a congratulatory welcome-back email after a successful login session is created.
 * - Deduplicates by `sessionId` in memory (handles retries/duplicate hook calls).
 * - Skips users who just signed up within the last 2 minutes (they already receive the signup welcome email).
 * - Enforces an atomic per-user DB cooldown (`LOGIN_EMAIL_COOLDOWN_MS`) across serverless instances.
 * - Never throws so authentication is never blocked or failed by email delivery.
 */
export async function handleLoginWelcomeEmail(
  userId: string,
  sessionId?: string | null,
  options?: { cooldownMs?: number; skipSignupGrace?: boolean }
): Promise<{ sent: boolean; reason?: string }> {
  if (sessionId) {
    if (processedLoginSessionIds.has(sessionId)) {
      return { sent: false, reason: "duplicate_session" };
    }
    processedLoginSessionIds.add(sessionId);
    const timer = setTimeout(() => processedLoginSessionIds.delete(sessionId), SESSION_DEDUP_TTL_MS);
    if (typeof timer.unref === "function") timer.unref();
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
      welcomeEmailSentAt: true,
      loginEmailSentAt: true,
      studentProfile: { select: { college: true } },
      organizerProfile: { select: { college: true } },
    },
  });

  if (!user || !user.email) {
    return { sent: false, reason: "missing_user_or_email" };
  }

  if (!options?.skipSignupGrace) {
    const now = Date.now();
    const justSignedUp = now - user.createdAt.getTime() < NEW_SIGNUP_GRACE_MS;
    const justGotSignupWelcome =
      user.welcomeEmailSentAt !== null && now - user.welcomeEmailSentAt.getTime() < NEW_SIGNUP_GRACE_MS;
    if (justSignedUp || justGotSignupWelcome) {
      return { sent: false, reason: "recent_signup" };
    }
  }

  const cooldownMs = options?.cooldownMs ?? LOGIN_EMAIL_COOLDOWN_MS;
  const cutoff = new Date(Date.now() - cooldownMs);
  const nowDate = new Date();

  const claimed = await prisma.user.updateMany({
    where: {
      id: user.id,
      OR: [{ loginEmailSentAt: null }, { loginEmailSentAt: { lt: cutoff } }],
    },
    data: { loginEmailSentAt: nowDate },
  });

  if (claimed.count !== 1) {
    return { sent: false, reason: "rate_limited" };
  }

  const college = user.organizerProfile?.college ?? user.studentProfile?.college ?? null;

  try {
    const result = await sendLoginWelcomeEmail({
      to: user.email,
      name: user.name,
      role: user.role,
      college,
    });

    if (!result.success) {
      // Restore previous timestamp so a transient provider failure doesn't lock out the next login
      await prisma.user
        .update({ where: { id: user.id }, data: { loginEmailSentAt: user.loginEmailSentAt } })
        .catch(() => {});
      console.error(`[login-email] Delivery failed for ${user.email} (user=${user.id}): ${formatError(result.error)}`);
      return { sent: false, reason: "provider_failed" };
    }

    console.info(`[login-email] Delivered login welcome email to ${user.email} (user=${user.id})`);
    return { sent: true };
  } catch (error) {
    await prisma.user
      .update({ where: { id: user.id }, data: { loginEmailSentAt: user.loginEmailSentAt } })
      .catch(() => {});
    console.error(`[login-email] Unexpected send error for ${user.email} (user=${user.id}):`, error);
    return { sent: false, reason: "unexpected_error" };
  }
}

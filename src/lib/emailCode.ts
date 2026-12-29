import { createHmac, randomInt, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";
import { sendEmail, sendSignupCodeEmail } from "@/lib/email";

// One-time 4-digit email codes, kept in the (otherwise unused) OtpVerification table under the key "email:<address>".
// Only an HMAC of the code is stored. A code lives 10 minutes, works once, and allows 5 guesses.
const TTL_MS = 10 * 60 * 1000;
const RESEND_AFTER_MS = 45 * 1000;
const MAX_GUESSES = 5;

const keyOf = (email: string) => `email:${email.trim().toLowerCase()}`;
const digest = (email: string, code: string) =>
  createHmac("sha256", process.env.BETTER_AUTH_SECRET ?? "").update(`${keyOf(email)}:${code}`).digest("hex");

/** Creates a fresh code (replacing any earlier one) and emails it. Returns an error message instead of throwing. */
export async function sendEmailCode(email: string): Promise<{ error?: string; resendAfterSec?: number }> {
  const key = keyOf(email);
  const last = await prisma.otpVerification.findFirst({ where: { phone: key }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
  if (last && Date.now() - last.createdAt.getTime() < RESEND_AFTER_MS) {
    const wait = Math.ceil((RESEND_AFTER_MS - (Date.now() - last.createdAt.getTime())) / 1000);
    return { error: `Please wait ${wait}s before asking for another code.`, resendAfterSec: wait };
  }

  const code = String(randomInt(0, 10000)).padStart(4, "0");
  await prisma.otpVerification.deleteMany({ where: { phone: key } }); // a new code kills the old one
  await prisma.otpVerification.create({ data: { phone: key, code: digest(email, code), expiresAt: new Date(Date.now() + TTL_MS) } });

  const sent = await sendSignupCodeEmail(email.trim(), code);
  if (!sent.success) {
    await prisma.otpVerification.deleteMany({ where: { phone: key } });
    return { error: "We couldn't send the code right now. Please try again in a moment." };
  }
  return { resendAfterSec: RESEND_AFTER_MS / 1000 };
}

/** Checks a code and, if right, consumes it. Every check spends one of the 5 guesses, even under parallel requests. */
export async function consumeEmailCode(email: string, code: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const key = keyOf(email);
  const row = await prisma.otpVerification.findFirst({ where: { phone: key }, orderBy: { createdAt: "desc" } });
  if (!row) return { ok: false, error: "Request a verification code first." };
  if (row.expiresAt < new Date()) {
    await prisma.otpVerification.deleteMany({ where: { phone: key } });
    return { ok: false, error: "This code has expired. Request a new one." };
  }

  // Spend a guess first (atomic), so concurrent attempts can't exceed the limit
  const spent = await prisma.otpVerification.updateMany({ where: { id: row.id, attempts: { lt: MAX_GUESSES } }, data: { attempts: { increment: 1 } } });
  if (spent.count === 0) {
    await prisma.otpVerification.deleteMany({ where: { phone: key } });
    return { ok: false, error: "Too many wrong attempts. Request a new code." };
  }

  const a = Buffer.from(digest(email, code), "hex");
  const b = Buffer.from(row.code, "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, error: `Incorrect code. ${MAX_GUESSES - row.attempts - 1} attempt(s) left, or request a new code.` };
  }
  // One time: delete only if still the same row (a parallel request with the right code can't reuse it)
  const used = await prisma.otpVerification.deleteMany({ where: { id: row.id } });
  return used.count === 1 ? { ok: true } : { ok: false, error: "This code was already used. Request a new one." };
}

const VERIFIED_TTL_MS = 20 * 60 * 1000;
const verifiedKeyOf = (email: string) => `verified:${email.trim().toLowerCase()}`;

/** Verify a 4-digit code inline and store a 20-minute server-side proof so account creation can finish in the same form. */
export async function verifyAndMarkEmail(email: string, code: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await consumeEmailCode(email, code);
  if (!res.ok) return res;
  const vKey = verifiedKeyOf(email);
  await prisma.otpVerification.deleteMany({ where: { phone: vKey } });
  await prisma.otpVerification.create({
    data: {
      phone: vKey,
      code: digest(vKey, "verified"),
      expiresAt: new Date(Date.now() + VERIFIED_TTL_MS),
    },
  });
  return { ok: true };
}

/** Consume the server-side inline email verification proof (one-time). */
export async function consumeVerifiedEmail(email: string): Promise<{ ok: true } | { ok: false }> {
  const vKey = verifiedKeyOf(email);
  const row = await prisma.otpVerification.findFirst({
    where: { phone: vKey, expiresAt: { gte: new Date() } },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  if (!row) return { ok: false };
  const deleted = await prisma.otpVerification.deleteMany({ where: { id: row.id } });
  return deleted.count === 1 ? { ok: true } : { ok: false };
}

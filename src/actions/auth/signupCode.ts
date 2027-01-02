"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { sendEmailCode, verifyAndMarkEmail } from "@/lib/emailCode";

/** Step 1 of any sign-up (organizer or student): email a 4-digit code. Throttled per address (45s) and per IP (10 an hour). */
export async function sendSignupCode(emailInput: string) {
  const parsed = z.string().trim().email().max(254).safeParse(emailInput);
  if (!parsed.success) return { success: false, error: "Enter a valid email address." };
  const email = parsed.data;

  try {
    const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const res = await sendEmailCode(email, `ip:${ip}`);
    return res.error
      ? { success: false, error: res.error, resendAfterSec: res.resendAfterSec }
      : { success: true, resendAfterSec: res.resendAfterSec };
  } catch (err) {
    console.error("sendSignupCode failed:", err);
    return { success: false, error: "Could not send the code. Please try again." };
  }
}

/** Inline email verification step: checks the 4-digit code and marks the email verified for account creation. */
export async function verifySignupEmailCode(emailInput: string, codeInput: string) {
  const parsedEmail = z.string().trim().email().max(254).safeParse(emailInput);
  if (!parsedEmail.success) return { success: false, error: "Enter a valid email address." };
  const parsedCode = z.string().trim().regex(/^\d{4}$/).safeParse(codeInput);
  if (!parsedCode.success) return { success: false, error: "Enter the 4-digit code from your email." };

  try {
    const res = await verifyAndMarkEmail(parsedEmail.data, parsedCode.data);
    return res.ok ? { success: true } : { success: false, error: res.error };
  } catch (err) {
    console.error("verifySignupEmailCode failed:", err);
    return { success: false, error: "Could not verify the code. Please try again." };
  }
}

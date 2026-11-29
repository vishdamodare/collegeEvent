"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { after } from "next/server";
import { sendOrganizerWelcomeEmail } from "@/lib/email";
import { organizerSignupSchema } from "@/validators/organizerSignupSchema";
import { consumeEmailCode, sendEmailCode } from "@/lib/emailCode";
import { headers } from "next/headers";
import { z } from "zod";

/** Step 1 of sign-up: email a 4-digit code. Throttled per address (45s) and per IP (10 an hour). */
export async function sendOrganizerSignupCode(emailInput: string) {
  const parsed = z.string().trim().email().max(254).safeParse(emailInput);
  if (!parsed.success) return { success: false, error: "Enter a valid email address." };
  const email = parsed.data;

  try {
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) return { success: false, error: "An account with this email already exists" };

    const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const ipKey = `ip:${ip}`;
    await prisma.otpVerification.deleteMany({ where: { phone: ipKey, createdAt: { lt: new Date(Date.now() - 3600_000) } } });
    if ((await prisma.otpVerification.count({ where: { phone: ipKey } })) >= 10) {
      return { success: false, error: "Too many code requests from this network. Please try again in an hour." };
    }
    await prisma.otpVerification.create({ data: { phone: ipKey, code: "-", expiresAt: new Date(Date.now() + 3600_000) } });

    const res = await sendEmailCode(email);
    return res.error ? { success: false, error: res.error, resendAfterSec: res.resendAfterSec } : { success: true, resendAfterSec: res.resendAfterSec };
  } catch (err) {
    console.error("sendOrganizerSignupCode failed:", err);
    return { success: false, error: "Could not send the code. Please try again." };
  }
}

/**
 * Colleges organizers can join: every registered college except ones whose only organizers are still awaiting
 * approval (a self-registered college isn't live until a super admin approves it). Colleges a super admin added
 * by hand have no organizers yet and are listed.
 */
export async function listColleges() {
  const [rows, orgs] = await Promise.all([
    prisma.college.findMany({ select: { name: true }, orderBy: { name: "asc" } }),
    prisma.organizerProfile.findMany({ select: { college: true, verificationStatus: true } }),
  ]);
  const key = (s: string) => s.trim().toLowerCase();
  const has = new Set(orgs.map((o) => key(o.college)));
  const live = new Set(orgs.filter((o) => o.verificationStatus === "APPROVED").map((o) => key(o.college)));
  return rows.map((r) => r.name).filter((n) => !has.has(key(n)) || live.has(key(n)));
}

export async function registerOrganizerAction(formData: unknown) {
  // 1. Server-side validation
  const validation = organizerSignupSchema.safeParse(formData);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.issues[0]?.message || "Validation failed",
    };
  }

  const { name, email, phone, password, college: collegeInput, newCollege, department, position, verificationDocument, emailCode } = validation.data;

  try {
    // Join a listed college, or register a new one (the college record is created below, live only once a super admin approves)
    const typed = collegeInput.replace(/\s+/g, " ");
    const registered = await prisma.college.findFirst({
      where: { name: { equals: typed, mode: "insensitive" } },
      select: { name: true },
    });
    if (newCollege) {
      if (typed.length < 3 || typed.length > 150) return { success: false, error: "Enter the college's full name (3–150 characters)." };
      if (registered) return { success: false, error: "This college is already on CollegeEvent. Choose “Join a college” and pick it from the list." };
    } else if (!registered) {
      return { success: false, error: "This college isn't listed. Choose “Register my college” to add it." };
    }
    const college = registered?.name ?? typed;

    // 2. Check for duplicate email
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });
    if (existingUser) {
      return {
        success: false,
        error: "An account with this email already exists",
      };
    }

    // The emailed code must match (and is spent here, so it works once). Done after the cheap checks above so a typo elsewhere doesn't burn it.
    const verified = await consumeEmailCode(email, emailCode);
    if (!verified.ok) return { success: false, error: verified.error };

    // 3. Create user in Better Auth
    const result = await auth.api.signUpEmail({
      body: {
        email,
        password,
        name,
      },
    });

    if (!result || !result.user) {
      return {
        success: false,
        error: "Failed to create authentication account",
      };
    }

    // 4. Prisma Transaction to save OrganizerProfile & metadata
    try {
      await prisma.$transaction([
        prisma.user.update({
          where: { id: result.user.id },
          data: {
            role: "ORGANIZER",
            emailVerified: true, // proven by the emailed code
            provider: "credentials",
            providerId: email,
          },
        }),
        ...(newCollege ? [prisma.college.create({ data: { name: college } })] : []),
        prisma.organizerProfile.create({
          data: {
            userId: result.user.id,
            college,
            department,
            position,
            phone,
            // Stays PENDING until a super admin approves it (Super Admin > Organizers); the admin layout blocks the rest.
            verificationStatus: "PENDING",
            verificationDocument: verificationDocument || null,
          },
        }),
      ]);
    } catch (transactionError) {
      // Manual Rollback to ensure no half-created users exist
      await prisma.user.delete({
        where: { id: result.user.id },
      }).catch((deleteErr) => {
        console.error("Cleanup of user failed during rollback:", deleteErr);
      });
      throw transactionError;
    }

    after(() => sendOrganizerWelcomeEmail({ to: email, name, college, department, position }).catch((err) => console.error("Organizer welcome email failed:", err)));

    return {
      success: true,
      message: "Organizer account created!",
    };
  } catch (error) {
    console.error("Organizer registration failed:", error);
    return {
      success: false,
      // Better Auth errors carry a user-facing body.message; anything else (e.g. DB errors)
      // stays in the server log so internals never reach the browser
      error: (error as { body?: { message?: string } })?.body?.message || "Something went wrong creating your account. Please try again.",
    };
  }
}

"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { after } from "next/server";
import { sendWelcomeEmail } from "@/lib/email";

export async function checkOAuthUserStatusAction() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return { success: false, error: "Not authenticated" };
    }

    // Check profiles
    const [student, organizer, userRecord] = await Promise.all([
      prisma.studentProfile.findUnique({
        where: { userId: session.user.id },
      }),
      prisma.organizerProfile.findUnique({
        where: { userId: session.user.id },
      }),
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: { id: true, role: true, email: true, name: true, image: true, provider: true, providerId: true },
      }),
    ]);

    // Synchronize provider and providerId inside User table for OAuth accounts if not populated
    if (userRecord && (!userRecord.provider || !userRecord.providerId)) {
      const account = await prisma.account.findFirst({
        where: { userId: session.user.id },
        orderBy: { createdAt: "asc" },
      });
      if (account) {
        await prisma.user.update({
          where: { id: session.user.id },
          data: {
            provider: account.providerId,
            providerId: account.accountId,
            // Only a Google-issued identity proves email ownership; password accounts must verify by email
            ...(account.providerId === "google" ? { emailVerified: true } : {}),
          },
        });
      }
    }

    const effectiveRole = userRecord?.role || (student ? "STUDENT" : organizer ? "ORGANIZER" : "STUDENT");

    // Accepted team members (invited by an organizer) work in the organizer console
    const teamAccess =
      effectiveRole === "STUDENT" &&
      !!(await prisma.organizerTeamMember.findFirst({
        where: { email: { equals: session.user.email, mode: "insensitive" }, status: "ACTIVE", organizer: { organizerProfile: { is: { verificationStatus: "APPROVED" } } } },
        select: { id: true },
      }));

    return {
      success: true,
      user: session.user,
      teamAccess,
      hasProfile: !!(student || organizer),
      role: effectiveRole,
      organizerStatus: organizer?.verificationStatus || null,
    };
  } catch (error) {
    console.error("Failed to check OAuth user status:", error);
    return { success: false, error: "Internal server error" };
  }
}

/**
 * Google sign-ups get a student profile straight away, so there is no extra screen between signing in and
 * registering. College and the rest are asked later (when they register for an event, or from their profile).
 * Never converts an organizer or admin account into a student.
 */
export async function ensureStudentProfileAction() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user) return { success: false };

    const account = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true, organizerProfile: { select: { id: true } } },
    });
    if (!account || account.role !== "STUDENT" || account.organizerProfile) return { success: false };

    // createMany + skipDuplicates is atomic: count is 1 only for the call that actually created the profile, so a
    // double-fired callback can't send two welcome emails.
    const { count } = await prisma.studentProfile.createMany({
      data: [{ userId: session.user.id, college: "", branch: "", academicYear: "", interests: [], profileImage: session.user.image || null }],
      skipDuplicates: true,
    });
    if (count === 1) {
      const { name, email } = session.user;
      after(() => sendWelcomeEmail(email, name).catch((err) => console.error("Welcome email failed:", err)));
    }
    return { success: true };
  } catch (error) {
    console.error("Failed to create student profile:", error);
    return { success: false };
  }
}

export async function completeOAuthStudentOnboardingAction(input: {
  college: string;
  branch?: string;
  academicYear?: string;
  graduationYear?: string;
  rollNumber?: string;
  interests?: string[];
}) {
  // Only college is required at onboarding; the rest can be added from the profile page
  const data = {
    ...input,
    college: input.college?.trim() ?? "",
    branch: input.branch ?? "",
    interests: input.interests ?? [],
  };
  const academicYear =
    data.academicYear && data.graduationYear
      ? `${data.academicYear} (${data.graduationYear})`
      : data.academicYear ?? "";

  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return { success: false, error: "Not authenticated" };
    }

    if (!data.college) {
      return { success: false, error: "Please enter your college." };
    }

    const hadProfile = !!(await prisma.studentProfile.findUnique({ where: { userId: session.user.id }, select: { id: true } }));

    await prisma.$transaction([
      prisma.user.update({
        where: { id: session.user.id },
        data: {
          role: "STUDENT",
        },
      }),
      prisma.studentProfile.upsert({
        where: { userId: session.user.id },
        create: {
          userId: session.user.id,
          college: data.college,
          branch: data.branch,
          academicYear,
          studentId: data.rollNumber || null,
          interests: data.interests,
          profileImage: session.user.image || null,
        },
        update: {
          college: data.college,
          branch: data.branch,
          academicYear,
          studentId: data.rollNumber || null,
          interests: data.interests,
          ...(session.user.image ? { profileImage: session.user.image } : {}),
        },
      }),
    ]);

    if (!hadProfile) {
      const { name, email } = session.user;
      after(() => sendWelcomeEmail(email, name, data.college).catch((err) => console.error("Welcome email failed:", err)));
    }

    return { success: true };
  } catch (error) {
    console.error("Failed to complete OAuth onboarding:", error);
    return {
      success: false,
      error: "Failed to complete onboarding details",
    };
  }
}

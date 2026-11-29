"use server";

import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/validators/loginSchema";

export async function loginAction(formData: unknown) {
  // 1. Validate credentials format using Zod
  const validation = loginSchema.safeParse(formData);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.issues[0]?.message || "Validation failed",
    };
  }

  const { email } = validation.data;

  try {
    // 2. Retrieve user and their roles/status
    const user = await prisma.user.findUnique({
      where: { email },
      include: { organizerProfile: true },
    });

    if (!user) {
      // Avoid revealing account existence for security
      return { success: true };
    }

    // 4. Prevent login based on Organizer approval status (Temporarily bypassed for inspection)
    if (user.role === "ORGANIZER") {
      // Bypassed PENDING/REJECTED/BLOCKED checks
    }

    // Accepted team members (invited by an organizer) are students by role but work in the organizer console
    let teamAccess = false;
    if (user.role === "STUDENT") {
      teamAccess = !!(await prisma.organizerTeamMember.findFirst({
        where: { email: { equals: user.email, mode: "insensitive" }, status: "ACTIVE", organizer: { organizerProfile: { is: { verificationStatus: "APPROVED" } } } },
        select: { id: true },
      }));
    }

    // Return success to proceed with Better Auth client signIn
    return { success: true, role: user.role, teamAccess };
  } catch (error) {
    console.error("Login action validation error:", error);
    return {
      success: false,
      error: "An unexpected error occurred. Please try again later.",
    };
  }
}

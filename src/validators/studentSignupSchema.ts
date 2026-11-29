import { z } from "zod";

// Sign-up asks only what's needed to create the account: name, email, password. College, branch, year and
// interests are filled in later (at registration or from the profile page).
export const studentSignupSchema = z.object({
  name: z.string().trim().min(1, { message: "Full name is required" }),
  email: z
    .string()
    .trim()
    .min(1, { message: "Email is required" })
    .email({ message: "Invalid email format" }),
  password: z
    .string()
    .min(8, { message: "Password must be at least 8 characters" }),
  // 4-digit code emailed to the address above (see sendSignupCode)
  emailCode: z.string().trim().regex(/^\d{4}$/, { message: "Enter the 4-digit code from your email" }),
  // Asked later, when the student registers for an event
  college: z.string().trim().optional().default(""),

  branch: z.string().optional().default(""),
  academicYear: z.string().optional().default(""),
  graduationYear: z
    .string()
    .regex(/^(\d{4})?$/, { message: "Graduation year must be a 4-digit number" })
    .optional()
    .default(""),
  rollNumber: z.string().optional(),
  interests: z.array(z.string()).optional().default([]),
  profileImage: z.string().optional(),
});

export type StudentSignupInput = z.infer<typeof studentSignupSchema>;

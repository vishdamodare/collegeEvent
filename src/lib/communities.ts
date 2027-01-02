import { z } from "zod";
import type {
  CommunityMemberRole,
  CommunityPostType,
  CommunityType,
  CommunityVisibility,
} from "@prisma/client";

// ─── Categories & Enums Metadata ────────────────────────────────────────────

export const COMMUNITY_CATEGORIES = [
  "Student Councils",
  "Technology & Coding",
  "Arts & Culture",
  "Entrepreneurship",
  "Academic Groups",
  "Sports Clubs",
  "Photography",
  "Gaming",
  "Robotics",
  "Social & Cultural Clubs",
  "Other Interests",
] as const;

export type CommunityCategory = (typeof COMMUNITY_CATEGORIES)[number];

export const COMMUNITY_TYPE_META: Record<
  CommunityType,
  { label: string; description: string; badge: string }
> = {
  OFFICIAL_STUDENT_COUNCIL: {
    label: "Official Student Council",
    description: "Apex elected or appointed student body representing a college.",
    badge: "Council",
  },
  COLLEGE_CLUB: {
    label: "College Club",
    description: "Student-led club affiliated with a campus or department.",
    badge: "Club",
  },
  SOCIETY: {
    label: "Society",
    description: "Cultural, technical, literary or debating society.",
    badge: "Society",
  },
  DEPARTMENT_COMMUNITY: {
    label: "Department Community",
    description: "Academic branch or department peer group.",
    badge: "Department",
  },
  INTEREST_BASED: {
    label: "Interest-Based Community",
    description: "Topic-focused community open to enthusiasts.",
    badge: "Interest",
  },
  INDEPENDENT_STUDENT: {
    label: "Independent Student Community",
    description: "Cross-campus or independent student collective.",
    badge: "Independent",
  },
};

export const COMMUNITY_VISIBILITY_META: Record<
  CommunityVisibility,
  { label: string; shortLabel: string; description: string }
> = {
  PUBLIC: {
    label: "Public",
    shortLabel: "Open to all",
    description: "Anyone can view the community and join instantly.",
  },
  APPROVAL_REQUIRED: {
    label: "Approval Required",
    shortLabel: "Request to join",
    description: "Publicly discoverable, but admins must approve new members.",
  },
  PRIVATE: {
    label: "Private",
    shortLabel: "Invite only",
    description: "Invitation-only community. Posts and members are hidden from non-members.",
  },
};

export const COMMUNITY_POST_TYPE_META: Record<
  CommunityPostType,
  { label: string; shortLabel: string }
> = {
  ANNOUNCEMENT: { label: "Announcement", shortLabel: "Announcement" },
  DISCUSSION: { label: "Discussion", shortLabel: "Discussion" },
  QUESTION: { label: "Question", shortLabel: "Question" },
  POLL: { label: "Poll", shortLabel: "Poll" },
  RESOURCE: { label: "Resource", shortLabel: "Resource" },
  EVENT_PROMOTION: { label: "Event Promotion", shortLabel: "Event" },
};

export const REACTION_EMOJIS = [
  { key: "LIKE", label: "Like", icon: "👍" },
  { key: "CELEBRATE", label: "Celebrate", icon: "🎉" },
  { key: "INSIGHTFUL", label: "Insightful", icon: "💡" },
  { key: "SUPPORT", label: "Support", icon: "❤️" },
] as const;

// ─── Role-Based Access Control (RBAC) ───────────────────────────────────────

const ROLE_RANK: Record<CommunityMemberRole, number> = {
  OWNER: 4,
  ADMIN: 3,
  MODERATOR: 2,
  MEMBER: 1,
};

export function hasRoleAtLeast(
  role: CommunityMemberRole | null | undefined,
  minRole: CommunityMemberRole
): boolean {
  if (!role) return false;
  return ROLE_RANK[role] >= ROLE_RANK[minRole];
}

export function canPostInCommunity(role: CommunityMemberRole | null | undefined): boolean {
  return hasRoleAtLeast(role, "MEMBER");
}

export function canModerateCommunity(role: CommunityMemberRole | null | undefined): boolean {
  return hasRoleAtLeast(role, "MODERATOR");
}

export function canManageCommunity(role: CommunityMemberRole | null | undefined): boolean {
  return hasRoleAtLeast(role, "ADMIN");
}

export function canManageAdmins(role: CommunityMemberRole | null | undefined): boolean {
  return role === "OWNER";
}

export function canPublishAnnouncement(role: CommunityMemberRole | null | undefined): boolean {
  return hasRoleAtLeast(role, "ADMIN");
}

export function canLinkCommunityEvents(role: CommunityMemberRole | null | undefined): boolean {
  return hasRoleAtLeast(role, "ADMIN");
}

// ─── Slug & Sanitization Helpers ────────────────────────────────────────────

export function slugifyCommunity(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['’"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function isSafeHttpUrl(value: string | null | undefined): boolean {
  if (!value) return true;
  if (value.startsWith("/")) return !value.startsWith("//");
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function sanitizePlainText(input: string): string {
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}

// ─── Sliding-Window Rate Limiter (In-Memory per server instance) ────────────

const rateLimitStore = new Map<string, number[]>();

export function checkCommunityRateLimit(
  userId: string,
  action: string,
  maxHits: number,
  windowMs: number
): { ok: true } | { ok: false; retryAfterSec: number } {
  const key = `${action}:${userId}`;
  const now = Date.now();
  const cutoff = now - windowMs;
  const timestamps = (rateLimitStore.get(key) ?? []).filter((ts) => ts > cutoff);

  if (timestamps.length >= maxHits) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateLimitStore.set(key, timestamps);
    return { ok: false, retryAfterSec };
  }

  timestamps.push(now);
  rateLimitStore.set(key, timestamps);
  return { ok: true };
}

// ─── Zod Validation Schemas ─────────────────────────────────────────────────

const optionalUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(isSafeHttpUrl, "Invalid URL")
  .optional()
  .nullable()
  .or(z.literal(""));

export const createCommunitySchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Community name must be at least 3 characters")
    .max(80, "Community name must be under 80 characters"),
  slug: z
    .string()
    .trim()
    .min(3, "Slug must be at least 3 characters")
    .max(64, "Slug must be under 64 characters")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug can only contain lowercase letters, numbers, and hyphens"),
  description: z
    .string()
    .trim()
    .min(20, "Description must be at least 20 characters")
    .max(2000, "Description must be under 2000 characters"),
  mission: z.string().trim().max(1000).optional().nullable(),
  rules: z.string().trim().max(3000).optional().nullable(),
  logoUrl: optionalUrlSchema,
  coverUrl: optionalUrlSchema,
  category: z.enum(COMMUNITY_CATEGORIES),
  communityType: z.enum([
    "OFFICIAL_STUDENT_COUNCIL",
    "COLLEGE_CLUB",
    "SOCIETY",
    "DEPARTMENT_COMMUNITY",
    "INTEREST_BASED",
    "INDEPENDENT_STUDENT",
  ]),
  visibility: z.enum(["PUBLIC", "APPROVAL_REQUIRED", "PRIVATE"]),
  collegeName: z.string().trim().max(160).optional().nullable(),
  collegeSlug: z.string().trim().max(100).optional().nullable(),
  university: z.string().trim().max(160).optional().nullable(),
  city: z.string().trim().max(80).optional().nullable(),
  state: z.string().trim().max(80).optional().nullable(),
  // Optional verification request submitted during creation
  requestVerification: z.boolean().optional(),
  verificationOrgName: z.string().trim().max(160).optional().nullable(),
  verificationRoleTitle: z.string().trim().max(120).optional().nullable(),
  verificationOfficialEmail: z.string().trim().email("Invalid official email").optional().or(z.literal("")),
  verificationDocUrl: optionalUrlSchema,
  verificationNotes: z.string().trim().max(1000).optional().nullable(),
});

export const updateCommunitySchema = z.object({
  communityId: z.string().uuid(),
  name: z.string().trim().min(3).max(80),
  description: z.string().trim().min(20).max(2000),
  mission: z.string().trim().max(1000).optional().nullable(),
  rules: z.string().trim().max(3000).optional().nullable(),
  logoUrl: optionalUrlSchema,
  coverUrl: optionalUrlSchema,
  category: z.enum(COMMUNITY_CATEGORIES),
  communityType: z.enum([
    "OFFICIAL_STUDENT_COUNCIL",
    "COLLEGE_CLUB",
    "SOCIETY",
    "DEPARTMENT_COMMUNITY",
    "INTEREST_BASED",
    "INDEPENDENT_STUDENT",
  ]),
  visibility: z.enum(["PUBLIC", "APPROVAL_REQUIRED", "PRIVATE"]),
  collegeName: z.string().trim().max(160).optional().nullable(),
  collegeSlug: z.string().trim().max(100).optional().nullable(),
  university: z.string().trim().max(160).optional().nullable(),
  city: z.string().trim().max(80).optional().nullable(),
  state: z.string().trim().max(80).optional().nullable(),
});

export const createPostSchema = z.object({
  communityId: z.string().uuid(),
  type: z.enum([
    "ANNOUNCEMENT",
    "DISCUSSION",
    "QUESTION",
    "POLL",
    "RESOURCE",
    "EVENT_PROMOTION",
  ]),
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(180),
  content: z.string().trim().min(2, "Post content cannot be empty").max(5000),
  mediaUrl: optionalUrlSchema,
  resourceUrl: optionalUrlSchema,
  linkedEventId: z.string().uuid().optional().nullable(),
  pollQuestion: z.string().trim().max(240).optional().nullable(),
  pollOptions: z.array(z.string().trim().min(1).max(120)).max(6).optional(),
  pollEndsAt: z.string().optional().nullable(),
});

export const createCommentSchema = z.object({
  postId: z.string().uuid(),
  parentId: z.string().uuid().optional().nullable(),
  content: z.string().trim().min(1, "Comment cannot be empty").max(2000),
});

export const reportContentSchema = z.object({
  communityId: z.string().uuid(),
  postId: z.string().uuid().optional().nullable(),
  commentId: z.string().uuid().optional().nullable(),
  reason: z.string().trim().min(3).max(120),
  details: z.string().trim().max(1000).optional().nullable(),
});

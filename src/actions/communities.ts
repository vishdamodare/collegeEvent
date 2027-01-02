"use server";

import { randomUUID } from "crypto";
import { cache } from "react";
import { revalidatePath, unstable_cache, updateTag } from "next/cache";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getRequestSession } from "@/lib/session-cache";
import { getAdminUser } from "@/lib/admin-auth";
import {
  checkCommunityRateLimit,
  createCommunitySchema,
  sanitizePlainText,
  slugifyCommunity,
} from "@/lib/communities";

export interface CommunityFilterInput {
  q?: string;
  category?: string;
  college?: string;
  university?: string;
  city?: string;
  state?: string;
  visibility?: "ALL" | "PUBLIC" | "APPROVAL_REQUIRED" | "PRIVATE";
  sort?: "popular" | "active" | "new" | "trending";
  page?: number;
  limit?: number;
  skipSession?: boolean;
}

const communityCardSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  logoUrl: true,
  coverUrl: true,
  category: true,
  communityType: true,
  visibility: true,
  collegeName: true,
  collegeSlug: true,
  university: true,
  city: true,
  state: true,
  isVerified: true,
  memberCount: true,
  postCount: true,
  lastActivityAt: true,
  createdAt: true,
} satisfies Prisma.CommunitySelect;

export type CommunityCardData = Prisma.CommunityGetPayload<{
  select: typeof communityCardSelect;
}> & {
  viewerRole?: string | null;
  viewerRequestStatus?: string | null;
};

async function attachViewerStatus<T extends { id: string }>(
  communities: T[],
  userId?: string | null
): Promise<(T & { viewerRole: string | null; viewerRequestStatus: string | null })[]> {
  if (!userId || communities.length === 0) {
    return communities.map((c) => ({ ...c, viewerRole: null, viewerRequestStatus: null }));
  }

  const ids = communities.map((c) => c.id);
  const [memberships, requests] = await Promise.all([
    prisma.communityMember.findMany({
      where: { userId, communityId: { in: ids } },
      select: { communityId: true, role: true },
    }),
    prisma.communityJoinRequest.findMany({
      where: { userId, communityId: { in: ids }, status: "PENDING" },
      select: { communityId: true, status: true },
    }),
  ]);

  const roleMap = new Map(memberships.map((m) => [m.communityId, m.role]));
  const reqMap = new Map(requests.map((r) => [r.communityId, r.status]));

  return communities.map((c) => ({
    ...c,
    viewerRole: roleMap.get(c.id) ?? null,
    viewerRequestStatus: reqMap.get(c.id) ?? null,
  }));
}

export async function listCommunities(filters: CommunityFilterInput = {}) {
  const session = filters.skipSession ? null : await getRequestSession();
  const userId = session?.user?.id ?? null;

  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(24, Math.max(6, filters.limit ?? 12));
  const skip = (page - 1) * limit;

  const where: Prisma.CommunityWhereInput = {};

  if (filters.q?.trim()) {
    const q = filters.q.trim();
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { collegeName: { contains: q, mode: "insensitive" } },
      { category: { contains: q, mode: "insensitive" } },
      { university: { contains: q, mode: "insensitive" } },
      { city: { contains: q, mode: "insensitive" } },
    ];
  }

  if (filters.category && filters.category !== "ALL") {
    where.category = filters.category;
  }
  if (filters.college?.trim()) {
    where.OR = [
      ...(where.OR ?? []),
      { collegeName: { contains: filters.college.trim(), mode: "insensitive" } },
      { collegeSlug: { equals: filters.college.trim(), mode: "insensitive" } },
    ];
  }
  if (filters.university?.trim()) {
    where.university = { contains: filters.university.trim(), mode: "insensitive" };
  }
  if (filters.city?.trim()) {
    where.city = { contains: filters.city.trim(), mode: "insensitive" };
  }
  if (filters.state?.trim()) {
    where.state = { contains: filters.state.trim(), mode: "insensitive" };
  }
  if (filters.visibility && filters.visibility !== "ALL") {
    where.visibility = filters.visibility;
  }

  let orderBy: Prisma.CommunityOrderByWithRelationInput[] = [
    { memberCount: "desc" },
    { lastActivityAt: "desc" },
  ];
  if (filters.sort === "active") {
    orderBy = [{ lastActivityAt: "desc" }, { postCount: "desc" }];
  } else if (filters.sort === "new") {
    orderBy = [{ createdAt: "desc" }];
  } else if (filters.sort === "trending") {
    orderBy = [{ postCount: "desc" }, { memberCount: "desc" }, { lastActivityAt: "desc" }];
  }

  const [items, total] = await Promise.all([
    prisma.community.findMany({
      where,
      select: communityCardSelect,
      orderBy,
      skip,
      take: limit,
    }),
    prisma.community.count({ where }),
  ]);

  const enriched = await attachViewerStatus(items, userId);

  return {
    items: enriched,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    hasMore: skip + items.length < total,
  };
}

export async function getDiscoveryHighlights(options?: { skipSession?: boolean }) {
  const session = options?.skipSession ? null : await getRequestSession();
  const userId = session?.user?.id ?? null;

  let userCollege: string | null = null;
  let userInterests: string[] = [];
  if (userId) {
    const [sp, op] = await Promise.all([
      prisma.studentProfile.findUnique({
        where: { userId },
        select: { college: true, interests: true },
      }),
      prisma.organizerProfile.findUnique({
        where: { userId },
        select: { college: true },
      }),
    ]);
    userCollege = sp?.college || op?.college || null;
    userInterests = sp?.interests ?? [];
  }

  const [trendingRaw, popularRaw, newRaw, yourCollegeRaw, recommendedRaw] = await Promise.all([
    prisma.community.findMany({
      where: { visibility: { not: "PRIVATE" } },
      select: communityCardSelect,
      orderBy: [{ postCount: "desc" }, { lastActivityAt: "desc" }],
      take: 4,
    }),
    prisma.community.findMany({
      where: { visibility: { not: "PRIVATE" } },
      select: communityCardSelect,
      orderBy: [{ memberCount: "desc" }, { createdAt: "desc" }],
      take: 4,
    }),
    prisma.community.findMany({
      where: { visibility: { not: "PRIVATE" } },
      select: communityCardSelect,
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
    userCollege
      ? prisma.community.findMany({
          where: {
            collegeName: { contains: userCollege, mode: "insensitive" },
          },
          select: communityCardSelect,
          orderBy: { memberCount: "desc" },
          take: 4,
        })
      : Promise.resolve([]),
    userInterests.length > 0
      ? prisma.community.findMany({
          where: {
            visibility: { not: "PRIVATE" },
            OR: userInterests.map((i) => ({
              OR: [
                { category: { contains: i, mode: "insensitive" } },
                { description: { contains: i, mode: "insensitive" } },
              ],
            })),
          },
          select: communityCardSelect,
          orderBy: { memberCount: "desc" },
          take: 4,
        })
      : Promise.resolve([]),
  ]);

  const [trending, popular, newlyCreated, yourCollege, recommended] = await Promise.all([
    attachViewerStatus(trendingRaw, userId),
    attachViewerStatus(popularRaw, userId),
    attachViewerStatus(newRaw, userId),
    attachViewerStatus(yourCollegeRaw, userId),
    attachViewerStatus(recommendedRaw, userId),
  ]);

  return {
    userCollege,
    trending,
    popular,
    newlyCreated,
    yourCollege,
    recommended,
  };
}

export async function createCommunity(rawInput: unknown) {
  const { session, access } = await getAdminUser();
  const userId = session?.user?.id;
  if (!userId) return { error: "Please log in as an Organizer to create a community." };
  if (!access) {
    return {
      error:
        "Only approved Organizers can create a community. Please sign up or log in with an Organizer account.",
    };
  }

  const rl = checkCommunityRateLimit(userId, "create_community", 5, 60 * 60 * 1000);
  if (!rl.ok) {
    return { error: `Rate limit reached. Try again in ${rl.retryAfterSec}s.` };
  }

  const parsed = createCommunitySchema.safeParse(rawInput);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid community details." };
  }
  const data = parsed.data;
  const slug = slugifyCommunity(data.slug || data.name);
  if (slug.length < 3) {
    return { error: "Please provide a valid URL slug (at least 3 characters)." };
  }

  const existing = await prisma.community.findUnique({ where: { slug }, select: { id: true } });
  if (existing) {
    return { error: "That community URL slug is already taken. Please choose another." };
  }

  try {
    const community = await prisma.$transaction(async (tx) => {
      // Never auto-verify based on communityType or collegeName
      const created = await tx.community.create({
        data: {
          name: sanitizePlainText(data.name),
          slug,
          description: sanitizePlainText(data.description),
          mission: data.mission ? sanitizePlainText(data.mission) : null,
          rules: data.rules ? sanitizePlainText(data.rules) : null,
          logoUrl: data.logoUrl || null,
          coverUrl: data.coverUrl || null,
          category: data.category,
          communityType: data.communityType,
          visibility: data.visibility,
          collegeName: data.collegeName ? sanitizePlainText(data.collegeName) : null,
          collegeSlug: data.collegeSlug || null,
          university: data.university ? sanitizePlainText(data.university) : null,
          city: data.city ? sanitizePlainText(data.city) : null,
          state: data.state ? sanitizePlainText(data.state) : null,
          isVerified: false,
          memberCount: 1,
          creatorId: userId,
        },
      });

      await tx.communityMember.create({
        data: {
          communityId: created.id,
          userId,
          role: "OWNER",
        },
      });

      if (data.requestVerification && data.verificationOrgName && data.verificationRoleTitle) {
        await tx.communityVerificationRequest.create({
          data: {
            communityId: created.id,
            requesterId: userId,
            organizationName: sanitizePlainText(data.verificationOrgName),
            roleTitle: sanitizePlainText(data.verificationRoleTitle),
            officialEmail: data.verificationOfficialEmail || null,
            documentUrl: data.verificationDocUrl || null,
            notes: data.verificationNotes ? sanitizePlainText(data.verificationNotes) : null,
            status: "PENDING",
          },
        });
      }

      return created;
    });

    revalidatePath("/communities");
    revalidatePath("/my-communities");
    revalidatePath("/sitemap.xml");
    updateTag("communities");
    return { ok: true, slug: community.slug, id: community.id };
  } catch (err) {
    console.error("createCommunity failed:", err);
    return { error: "Failed to create community. Please try again." };
  }
}

export const getCommunityProfile = cache(async (slug: string, inviteToken?: string | null) => {
  const session = await getRequestSession();
  const userId = session?.user?.id ?? null;

  const community = await prisma.community.findUnique({
    where: { slug },
    include: {
      creator: {
        select: { id: true, name: true, image: true },
      },
      _count: {
        select: {
          members: true,
          posts: true,
          events: true,
          joinRequests: { where: { status: "PENDING" } },
          reports: { where: { status: "PENDING" } },
        },
      },
    },
  });

  if (!community) return null;

  const [membership, joinRequest, invitation] = userId
    ? await Promise.all([
        prisma.communityMember.findUnique({
          where: { communityId_userId: { communityId: community.id, userId } },
        }),
        prisma.communityJoinRequest.findUnique({
          where: { communityId_userId: { communityId: community.id, userId } },
        }),
        inviteToken
          ? prisma.communityInvitation.findFirst({
              where: {
                communityId: community.id,
                token: inviteToken,
                status: "PENDING",
                expiresAt: { gt: new Date() },
              },
            })
          : session?.user?.email
            ? prisma.communityInvitation.findFirst({
                where: {
                  communityId: community.id,
                  inviteeEmail: { equals: session.user.email, mode: "insensitive" },
                  status: "PENDING",
                  expiresAt: { gt: new Date() },
                },
              })
            : Promise.resolve(null),
      ])
    : [null, null, null];

  const isPrivateLocked = community.visibility === "PRIVATE" && !membership;

  // Fetch members and events only if permitted
  const [members, events, verificationRequest] = isPrivateLocked
    ? [[], [], null]
    : await Promise.all([
        prisma.communityMember.findMany({
          where: { communityId: community.id },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                image: true,
                studentProfile: {
                  select: { college: true, branch: true, academicYear: true, profileImage: true },
                },
              },
            },
          },
          orderBy: [{ role: "asc" }, { joinedAt: "asc" }],
          take: 60,
        }),
        prisma.event.findMany({
          where: {
            communityId: community.id,
            status: { in: ["PUBLISHED", "COMPLETED"] },
          },
          include: {
            category: true,
            images: { where: { isHero: true }, take: 1 },
            _count: { select: { registrations: true } },
          },
          orderBy: { date: "asc" },
          take: 24,
        }),
        prisma.communityVerificationRequest.findFirst({
          where: { communityId: community.id },
          orderBy: { createdAt: "desc" },
          select: { status: true, createdAt: true },
        }),
      ]);

  return {
    community,
    viewerRole: membership?.role ?? null,
    viewerRequestStatus: joinRequest?.status ?? null,
    hasValidInvite: !!invitation,
    inviteToken: invitation?.token ?? null,
    isPrivateLocked,
    members,
    events,
    verificationStatus: verificationRequest?.status ?? null,
  };
});

const communityCacheKey = process.env.VERCEL_GIT_COMMIT_SHA ?? "dev";

function hydratePublicCommunityBundle<
  T extends {
    community: {
      createdAt: Date | string;
      updatedAt: Date | string;
      lastActivityAt: Date | string;
      verifiedAt: Date | string | null;
    };
    members: Array<{ joinedAt: Date | string }>;
    events: Array<{ date: Date | string; createdAt: Date | string; updatedAt: Date | string }>;
    posts: Array<{
      createdAt: Date | string;
      updatedAt: Date | string;
      poll: { createdAt: Date | string; endsAt: Date | string | null } | null;
      linkedEvent: { date: Date | string } | null;
      comments: Array<{ createdAt: Date | string; updatedAt: Date | string }>;
    }>;
  },
>(bundle: T): T {
  return {
    ...bundle,
    community: {
      ...bundle.community,
      createdAt: new Date(bundle.community.createdAt),
      updatedAt: new Date(bundle.community.updatedAt),
      lastActivityAt: new Date(bundle.community.lastActivityAt),
      verifiedAt: bundle.community.verifiedAt ? new Date(bundle.community.verifiedAt) : null,
    },
    members: bundle.members.map((m) => ({ ...m, joinedAt: new Date(m.joinedAt) })),
    events: bundle.events.map((e) => ({
      ...e,
      date: new Date(e.date),
      createdAt: new Date(e.createdAt),
      updatedAt: new Date(e.updatedAt),
    })),
    posts: bundle.posts.map((p) => ({
      ...p,
      createdAt: new Date(p.createdAt),
      updatedAt: new Date(p.updatedAt),
      poll: p.poll
        ? {
            ...p.poll,
            createdAt: new Date(p.poll.createdAt),
            endsAt: p.poll.endsAt ? new Date(p.poll.endsAt) : null,
          }
        : null,
      linkedEvent: p.linkedEvent ? { ...p.linkedEvent, date: new Date(p.linkedEvent.date) } : null,
      comments: p.comments.map((c) => ({
        ...c,
        createdAt: new Date(c.createdAt),
        updatedAt: new Date(c.updatedAt),
      })),
    })),
  };
}

/**
 * Cached public community profile + initial 20 posts for PUBLIC and APPROVAL_REQUIRED communities.
 * Never caches PRIVATE communities or any user-specific membership/reaction/bookmark/vote state.
 */
export const getCachedPublicCommunityPageBundle = cache(async (slug: string) => {
  const cached = await unstable_cache(
    async () => {
      const community = await prisma.community.findUnique({
        where: { slug },
        include: {
          creator: { select: { id: true, name: true, image: true } },
          _count: {
            select: {
              members: true,
              posts: true,
              events: true,
              joinRequests: { where: { status: "PENDING" } },
              reports: { where: { status: "PENDING" } },
            },
          },
        },
      });

      if (!community || community.visibility === "PRIVATE") return null;

      const [members, events, verificationRequest, rawPosts] = await Promise.all([
        prisma.communityMember.findMany({
          where: { communityId: community.id },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                image: true,
                studentProfile: {
                  select: { college: true, branch: true, academicYear: true, profileImage: true },
                },
              },
            },
          },
          orderBy: [{ role: "asc" }, { joinedAt: "asc" }],
          take: 60,
        }),
        prisma.event.findMany({
          where: {
            communityId: community.id,
            status: { in: ["PUBLISHED", "COMPLETED"] },
          },
          include: {
            category: true,
            images: { where: { isHero: true }, take: 1 },
            _count: { select: { registrations: true } },
          },
          orderBy: { date: "asc" },
          take: 24,
        }),
        prisma.communityVerificationRequest.findFirst({
          where: { communityId: community.id },
          orderBy: { createdAt: "desc" },
          select: { status: true, createdAt: true },
        }),
        prisma.communityPost.findMany({
          where: { communityId: community.id },
          include: {
            author: {
              select: {
                id: true,
                name: true,
                image: true,
                studentProfile: { select: { college: true, profileImage: true } },
              },
            },
            linkedEvent: {
              select: {
                id: true,
                title: true,
                slug: true,
                date: true,
                location: true,
                images: { where: { isHero: true }, take: 1 },
              },
            },
            poll: {
              include: {
                options: { orderBy: { sortOrder: "asc" } },
              },
            },
            comments: {
              include: {
                author: {
                  select: {
                    id: true,
                    name: true,
                    image: true,
                    studentProfile: { select: { profileImage: true } },
                  },
                },
              },
              orderBy: { createdAt: "asc" },
            },
          },
          orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
          take: 20,
        }),
      ]);

      const roleMap = new Map(members.map((m) => [m.userId, m.role]));
      const missingAuthorIds = Array.from(
        new Set(rawPosts.map((p) => p.authorId).filter((id) => !roleMap.has(id))),
      );
      if (missingAuthorIds.length > 0) {
        const extra = await prisma.communityMember.findMany({
          where: { communityId: community.id, userId: { in: missingAuthorIds } },
          select: { userId: true, role: true },
        });
        for (const m of extra) roleMap.set(m.userId, m.role);
      }

      const posts = rawPosts.map((p) => ({
        ...p,
        authorRole: roleMap.get(p.authorId) ?? ("MEMBER" as const),
        viewerReaction: null as string | null,
        isBookmarked: false,
        viewerPollOptionId: null as string | null,
      }));

      return {
        community,
        viewerRole: null,
        viewerRequestStatus: null,
        hasValidInvite: false,
        inviteToken: null,
        isPrivateLocked: false,
        members,
        events,
        verificationStatus: verificationRequest?.status ?? null,
        posts,
      };
    },
    ["public-community-page", communityCacheKey, slug],
    { revalidate: 30, tags: ["communities", `community-${slug}`] },
  )();

  return cached ? hydratePublicCommunityBundle(cached) : null;
});

/**
 * Per-user overlay for signed-in visitors viewing a cached public community:
 * fetches only that user's membership, join request, reactions, bookmarks, and poll votes.
 */
export async function getCommunityViewerOverlay(params: {
  communityId: string;
  userId: string;
  userEmail?: string | null;
  inviteToken?: string | null;
  postIds: string[];
  pollIds: string[];
}) {
  const { communityId, userId, userEmail, inviteToken, postIds, pollIds } = params;
  const [membership, joinRequest, invitation, reactions, bookmarks, pollVotes] = await Promise.all([
    prisma.communityMember.findUnique({
      where: { communityId_userId: { communityId, userId } },
      select: { role: true },
    }),
    prisma.communityJoinRequest.findUnique({
      where: { communityId_userId: { communityId, userId } },
      select: { status: true },
    }),
    inviteToken
      ? prisma.communityInvitation.findFirst({
          where: { communityId, token: inviteToken, status: "PENDING", expiresAt: { gt: new Date() } },
          select: { token: true },
        })
      : userEmail
        ? prisma.communityInvitation.findFirst({
            where: {
              communityId,
              inviteeEmail: { equals: userEmail, mode: "insensitive" },
              status: "PENDING",
              expiresAt: { gt: new Date() },
            },
            select: { token: true },
          })
        : Promise.resolve(null),
    postIds.length > 0
      ? prisma.communityReaction.findMany({
          where: { userId, postId: { in: postIds } },
          select: { postId: true, emoji: true },
        })
      : Promise.resolve([]),
    postIds.length > 0
      ? prisma.communityBookmark.findMany({
          where: { userId, postId: { in: postIds } },
          select: { postId: true },
        })
      : Promise.resolve([]),
    pollIds.length > 0
      ? prisma.communityPollVote.findMany({
          where: { userId, pollId: { in: pollIds } },
          select: { pollId: true, optionId: true },
        })
      : Promise.resolve([]),
  ]);

  return {
    viewerRole: membership?.role ?? null,
    viewerRequestStatus: joinRequest?.status ?? null,
    hasValidInvite: !!invitation,
    inviteToken: invitation?.token ?? null,
    reactionMap: new Map(reactions.map((r) => [r.postId, r.emoji])),
    bookmarkSet: new Set(bookmarks.map((b) => b.postId)),
    voteMap: new Map(pollVotes.map((v) => [v.pollId, v.optionId])),
  };
}

export async function joinOrRequestCommunity(communityId: string, message?: string) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Please log in to join this community." };

  const rl = checkCommunityRateLimit(userId, "join_community", 15, 10 * 60 * 1000);
  if (!rl.ok) return { error: `Too many requests. Please wait ${rl.retryAfterSec}s.` };

  const community = await prisma.community.findUnique({
    where: { id: communityId },
    select: { id: true, name: true, slug: true, visibility: true },
  });
  if (!community) return { error: "Community not found." };

  const existingMember = await prisma.communityMember.findUnique({
    where: { communityId_userId: { communityId, userId } },
  });
  if (existingMember) return { ok: true, status: "JOINED" as const };

  if (community.visibility === "PRIVATE") {
    // Check if user has a pending invitation by email
    const userEmail = session.user.email;
    const invite = userEmail
      ? await prisma.communityInvitation.findFirst({
          where: {
            communityId,
            inviteeEmail: { equals: userEmail, mode: "insensitive" },
            status: "PENDING",
            expiresAt: { gt: new Date() },
          },
        })
      : null;

    if (!invite) {
      return { error: "This is a private community. You need an invitation from an admin to join." };
    }

    await prisma.$transaction(async (tx) => {
      await tx.communityMember.create({
        data: { communityId, userId, role: "MEMBER" },
      });
      await tx.communityInvitation.update({
        where: { id: invite.id },
        data: { status: "ACCEPTED", inviteeUserId: userId },
      });
      await tx.community.update({
        where: { id: communityId },
        data: { memberCount: { increment: 1 }, lastActivityAt: new Date() },
      });
    });

    revalidatePath(`/communities/${community.slug}`);
    revalidatePath("/communities");
    revalidatePath("/my-communities");
    return { ok: true, status: "JOINED" as const };
  }

  if (community.visibility === "APPROVAL_REQUIRED") {
    const cleanMessage = message ? sanitizePlainText(message).slice(0, 500) : null;
    await prisma.communityJoinRequest.upsert({
      where: { communityId_userId: { communityId, userId } },
      update: { status: "PENDING", message: cleanMessage, reviewedById: null, reviewedAt: null },
      create: { communityId, userId, message: cleanMessage, status: "PENDING" },
    });

    // Notify community admins/owner
    const admins = await prisma.communityMember.findMany({
      where: { communityId, role: { in: ["OWNER", "ADMIN"] } },
      select: { userId: true },
    });
    if (admins.length > 0) {
      await prisma.notification.createMany({
        data: admins.map((a) => ({
          userId: a.userId,
          message: `${session.user.name} requested to join ${community.name}.`,
          link: `/communities/${community.slug}/settings`,
          category: "COMMUNITY",
          communityId,
        })),
      });
    }

    revalidatePath(`/communities/${community.slug}`);
    revalidatePath("/my-communities");
    return { ok: true, status: "PENDING" as const };
  }

  // PUBLIC community: instant join
  await prisma.$transaction(async (tx) => {
    await tx.communityMember.create({
      data: { communityId, userId, role: "MEMBER" },
    });
    await tx.community.update({
      where: { id: communityId },
      data: { memberCount: { increment: 1 }, lastActivityAt: new Date() },
    });
  });

  revalidatePath(`/communities/${community.slug}`);
  revalidatePath("/communities");
  revalidatePath("/my-communities");
  return { ok: true, status: "JOINED" as const };
}

export async function acceptCommunityInvitation(token: string) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Please log in to accept this invitation." };

  const invite = await prisma.communityInvitation.findUnique({
    where: { token },
    include: { community: { select: { id: true, slug: true, name: true } } },
  });
  if (!invite || invite.status !== "PENDING" || invite.expiresAt < new Date()) {
    return { error: "This invitation is invalid or has expired." };
  }

  if (
    session.user.email &&
    invite.inviteeEmail.toLowerCase() !== session.user.email.toLowerCase()
  ) {
    return { error: "This invitation was sent to a different email address." };
  }

  await prisma.$transaction(async (tx) => {
    const exists = await tx.communityMember.findUnique({
      where: { communityId_userId: { communityId: invite.communityId, userId } },
    });
    if (!exists) {
      await tx.communityMember.create({
        data: { communityId: invite.communityId, userId, role: "MEMBER" },
      });
      await tx.community.update({
        where: { id: invite.communityId },
        data: { memberCount: { increment: 1 }, lastActivityAt: new Date() },
      });
    }
    await tx.communityInvitation.update({
      where: { id: invite.id },
      data: { status: "ACCEPTED", inviteeUserId: userId },
    });
  });

  revalidatePath(`/communities/${invite.community.slug}`);
  revalidatePath("/my-communities");
  return { ok: true, slug: invite.community.slug };
}

export async function leaveCommunity(communityId: string) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Unauthorized" };

  const membership = await prisma.communityMember.findUnique({
    where: { communityId_userId: { communityId, userId } },
    include: { community: { select: { slug: true } } },
  });
  if (!membership) return { error: "You are not a member of this community." };

  if (membership.role === "OWNER") {
    return {
      error: "As the community owner, please transfer ownership in Settings before leaving.",
    };
  }

  await prisma.$transaction(async (tx) => {
    await tx.communityMember.delete({
      where: { communityId_userId: { communityId, userId } },
    });
    await tx.community.update({
      where: { id: communityId },
      data: { memberCount: { decrement: 1 } },
    });
  });

  revalidatePath(`/communities/${membership.community.slug}`);
  revalidatePath("/communities");
  revalidatePath("/my-communities");
  return { ok: true };
}

export async function getMyCommunitiesDashboard() {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return null;

  const memberships = await prisma.communityMember.findMany({
    where: { userId },
    include: {
      community: {
        select: communityCardSelect,
      },
    },
    orderBy: { joinedAt: "desc" },
  });

  const joinedIds = memberships.map((m) => m.communityId);
  const managed = memberships.filter((m) =>
    ["OWNER", "ADMIN", "MODERATOR"].includes(m.role)
  );
  const joined = memberships.map((m) => ({
    ...m.community,
    viewerRole: m.role,
    viewerRequestStatus: null,
  }));

  const [pendingRequests, invitations, announcements, notifications, upcomingEvents, suggestedRaw] =
    await Promise.all([
      prisma.communityJoinRequest.findMany({
        where: { userId, status: "PENDING" },
        include: { community: { select: communityCardSelect } },
        orderBy: { createdAt: "desc" },
      }),
      session.user.email
        ? prisma.communityInvitation.findMany({
            where: {
              inviteeEmail: { equals: session.user.email, mode: "insensitive" },
              status: "PENDING",
              expiresAt: { gt: new Date() },
            },
            include: {
              community: { select: communityCardSelect },
              inviter: { select: { name: true } },
            },
            orderBy: { createdAt: "desc" },
          })
        : Promise.resolve([]),
      joinedIds.length > 0
        ? prisma.communityPost.findMany({
            where: {
              communityId: { in: joinedIds },
              type: "ANNOUNCEMENT",
            },
            include: {
              community: { select: { id: true, name: true, slug: true, logoUrl: true } },
              author: { select: { id: true, name: true, image: true } },
            },
            orderBy: { createdAt: "desc" },
            take: 8,
          })
        : Promise.resolve([]),
      prisma.notification.findMany({
        where: { userId, category: "COMMUNITY" },
        orderBy: { createdAt: "desc" },
        take: 15,
      }),
      joinedIds.length > 0
        ? prisma.event.findMany({
            where: {
              communityId: { in: joinedIds },
              status: "PUBLISHED",
              date: { gte: new Date() },
            },
            include: {
              category: true,
              community: { select: { id: true, name: true, slug: true } },
              images: { where: { isHero: true }, take: 1 },
            },
            orderBy: { date: "asc" },
            take: 6,
          })
        : Promise.resolve([]),
      prisma.community.findMany({
        where: {
          id: { notIn: joinedIds.length > 0 ? joinedIds : [randomUUID()] },
          visibility: { not: "PRIVATE" },
        },
        select: communityCardSelect,
        orderBy: [{ memberCount: "desc" }, { lastActivityAt: "desc" }],
        take: 4,
      }),
    ]);

  const suggested = await attachViewerStatus(suggestedRaw, userId);

  return {
    joined,
    managed: managed.map((m) => ({
      ...m.community,
      viewerRole: m.role,
      viewerRequestStatus: null,
    })),
    pendingRequests,
    invitations,
    announcements,
    notifications,
    upcomingEvents,
    suggested,
  };
}

export async function markCommunityNotificationsRead() {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Unauthorized" };

  await prisma.notification.updateMany({
    where: { userId, category: "COMMUNITY", read: false },
    data: { read: true },
  });

  revalidatePath("/my-communities");
  revalidatePath("/dashboard/notifications");
  return { ok: true };
}

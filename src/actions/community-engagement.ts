"use server";

import { revalidatePath, updateTag } from "next/cache";
import type { CommunityPostType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getRequestSession } from "@/lib/session-cache";
import {
  canModerateCommunity,
  canPostInCommunity,
  canPublishAnnouncement,
  checkCommunityRateLimit,
  createCommentSchema,
  createPostSchema,
  reportContentSchema,
  sanitizePlainText,
} from "@/lib/communities";

export async function listCommunityPosts(
  communityId: string,
  options: {
    type?: CommunityPostType | "ALL";
    bookmarkedOnly?: boolean;
    take?: number;
    skipVisibilityCheck?: boolean;
  } = {}
) {
  const session = await getRequestSession();
  const userId = session?.user?.id ?? null;

  if (!options.skipVisibilityCheck) {
    const community = await prisma.community.findUnique({
      where: { id: communityId },
      select: { id: true, visibility: true },
    });
    if (!community) return { posts: [], locked: false };

    if (community.visibility === "PRIVATE") {
      const membership = userId
        ? await prisma.communityMember.findUnique({
            where: { communityId_userId: { communityId, userId } },
            select: { role: true },
          })
        : null;
      if (!membership) return { posts: [], locked: true };
    }
  }

  const take = Math.min(40, Math.max(10, options.take ?? 20));
  const where: {
    communityId: string;
    type?: CommunityPostType;
    bookmarks?: { some: { userId: string } };
  } = { communityId };

  if (options.type && options.type !== "ALL") {
    where.type = options.type;
  }
  if (options.bookmarkedOnly && userId) {
    where.bookmarks = { some: { userId } };
  }

  const posts = await prisma.communityPost.findMany({
    where,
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
          votes: userId ? { where: { userId }, select: { optionId: true } } : false,
        },
      },
      reactions: userId ? { where: { userId }, select: { emoji: true } } : false,
      bookmarks: userId ? { where: { userId }, select: { id: true } } : false,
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
    take,
  });

  // Also fetch member roles for authors so UI can display OWNER / ADMIN / MOD badges
  const authorIds = Array.from(new Set(posts.map((p) => p.authorId)));
  const authorMemberships = await prisma.communityMember.findMany({
    where: { communityId, userId: { in: authorIds } },
    select: { userId: true, role: true },
  });
  const roleMap = new Map(authorMemberships.map((m) => [m.userId, m.role]));

  return {
    locked: false,
    posts: posts.map((p) => ({
      ...p,
      authorRole: roleMap.get(p.authorId) ?? "MEMBER",
      viewerReaction: Array.isArray(p.reactions) ? p.reactions[0]?.emoji ?? null : null,
      isBookmarked: Array.isArray(p.bookmarks) ? p.bookmarks.length > 0 : false,
      viewerPollOptionId:
        p.poll && Array.isArray(p.poll.votes) ? p.poll.votes[0]?.optionId ?? null : null,
    })),
  };
}

export async function createCommunityPost(rawInput: unknown) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Please log in to publish a post." };

  const rl = checkCommunityRateLimit(userId, "create_post", 10, 10 * 60 * 1000);
  if (!rl.ok) return { error: `Posting too fast. Try again in ${rl.retryAfterSec}s.` };

  const parsed = createPostSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid post details." };
  }
  const data = parsed.data;

  const membership = await prisma.communityMember.findUnique({
    where: { communityId_userId: { communityId: data.communityId, userId } },
    include: { community: { select: { id: true, name: true, slug: true } } },
  });
  if (!membership || !canPostInCommunity(membership.role)) {
    return { error: "Join this community to post." };
  }

  if (data.type === "ANNOUNCEMENT" && !canPublishAnnouncement(membership.role)) {
    return { error: "Only community admins and owners can publish announcements." };
  }

  if (data.type === "POLL") {
    const validOptions = (data.pollOptions ?? []).map((o) => o.trim()).filter(Boolean);
    if (validOptions.length < 2) {
      return { error: "Polls must have at least 2 options." };
    }
  }

  try {
    const post = await prisma.$transaction(async (tx) => {
      const created = await tx.communityPost.create({
        data: {
          communityId: data.communityId,
          authorId: userId,
          type: data.type,
          title: sanitizePlainText(data.title),
          content: sanitizePlainText(data.content),
          mediaUrl: data.mediaUrl || null,
          resourceUrl: data.resourceUrl || null,
          linkedEventId: data.linkedEventId || null,
        },
      });

      if (data.type === "POLL") {
        const validOptions = (data.pollOptions ?? []).map((o) => sanitizePlainText(o)).filter(Boolean);
        await tx.communityPoll.create({
          data: {
            postId: created.id,
            question: sanitizePlainText(data.pollQuestion || data.title),
            endsAt: data.pollEndsAt ? new Date(data.pollEndsAt) : null,
            options: {
              create: validOptions.map((text, idx) => ({
                text,
                sortOrder: idx,
              })),
            },
          },
        });
      }

      await tx.community.update({
        where: { id: data.communityId },
        data: { postCount: { increment: 1 }, lastActivityAt: new Date() },
      });

      return created;
    });

    // Notify members for Announcements (cap to 200 to stay fast)
    if (data.type === "ANNOUNCEMENT") {
      const members = await prisma.communityMember.findMany({
        where: { communityId: data.communityId, userId: { not: userId } },
        select: { userId: true },
        take: 200,
      });
      if (members.length > 0) {
        await prisma.notification.createMany({
          data: members.map((m) => ({
            userId: m.userId,
            message: `New announcement in ${membership.community.name}: ${sanitizePlainText(data.title)}`,
            link: `/communities/${membership.community.slug}`,
            category: "COMMUNITY",
            communityId: data.communityId,
          })),
        });
      }
    }

    revalidatePath(`/communities/${membership.community.slug}`);
    revalidatePath("/my-communities");
    updateTag("communities");
    return { ok: true, id: post.id };
  } catch (err) {
    console.error("createCommunityPost failed:", err);
    return { error: "Failed to publish post." };
  }
}

export async function updateCommunityPost(
  postId: string,
  input: { title: string; content: string; resourceUrl?: string | null }
) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Unauthorized" };

  const post = await prisma.communityPost.findUnique({
    where: { id: postId },
    include: { community: { select: { slug: true } } },
  });
  if (!post) return { error: "Post not found." };
  if (post.authorId !== userId) {
    return { error: "You can only edit your own posts." };
  }

  const title = sanitizePlainText(input.title);
  const content = sanitizePlainText(input.content);
  if (title.length < 3 || content.length < 2) {
    return { error: "Title and content are too short." };
  }

  await prisma.communityPost.update({
    where: { id: postId },
    data: {
      title: title.slice(0, 180),
      content: content.slice(0, 5000),
      resourceUrl: input.resourceUrl || null,
      isEdited: true,
    },
  });

  revalidatePath(`/communities/${post.community.slug}`);
  updateTag("communities");
  return { ok: true };
}

export async function deleteCommunityPost(postId: string) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Unauthorized" };

  const post = await prisma.communityPost.findUnique({
    where: { id: postId },
    include: { community: { select: { slug: true } } },
  });
  if (!post) return { error: "Post not found." };

  const membership = await prisma.communityMember.findUnique({
    where: { communityId_userId: { communityId: post.communityId, userId } },
  });

  if (post.authorId !== userId && !canModerateCommunity(membership?.role)) {
    return { error: "You do not have permission to delete this post." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.communityPost.delete({ where: { id: postId } });
    await tx.community.update({
      where: { id: post.communityId },
      data: { postCount: { decrement: 1 } },
    });
  });

  revalidatePath(`/communities/${post.community.slug}`);
  updateTag("communities");
  return { ok: true };
}

export async function togglePinPost(postId: string) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Unauthorized" };

  const post = await prisma.communityPost.findUnique({
    where: { id: postId },
    include: { community: { select: { slug: true } } },
  });
  if (!post) return { error: "Post not found." };

  const membership = await prisma.communityMember.findUnique({
    where: { communityId_userId: { communityId: post.communityId, userId } },
  });
  if (!canModerateCommunity(membership?.role)) {
    return { error: "Only moderators and admins can pin posts." };
  }

  const updated = await prisma.communityPost.update({
    where: { id: postId },
    data: { isPinned: !post.isPinned },
  });

  revalidatePath(`/communities/${post.community.slug}`);
  updateTag("communities");
  return { ok: true, isPinned: updated.isPinned };
}

export async function togglePostReaction(postId: string, emoji = "LIKE") {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Please log in to react." };

  const post = await prisma.communityPost.findUnique({
    where: { id: postId },
    include: { community: { select: { id: true, slug: true, visibility: true } } },
  });
  if (!post) return { error: "Post not found." };

  if (post.community.visibility === "PRIVATE") {
    const m = await prisma.communityMember.findUnique({
      where: { communityId_userId: { communityId: post.communityId, userId } },
    });
    if (!m) return { error: "Private community." };
  }

  const existing = await prisma.communityReaction.findUnique({
    where: { postId_userId: { postId, userId } },
  });

  if (existing && existing.emoji === emoji) {
    await prisma.$transaction(async (tx) => {
      await tx.communityReaction.delete({ where: { id: existing.id } });
      await tx.communityPost.update({
        where: { id: postId },
        data: { reactionCount: { decrement: 1 } },
      });
    });
    revalidatePath(`/communities/${post.community.slug}`);
    return { ok: true, emoji: null };
  }

  if (existing) {
    await prisma.communityReaction.update({
      where: { id: existing.id },
      data: { emoji },
    });
    revalidatePath(`/communities/${post.community.slug}`);
    return { ok: true, emoji };
  }

  await prisma.$transaction(async (tx) => {
    await tx.communityReaction.create({ data: { postId, userId, emoji } });
    await tx.communityPost.update({
      where: { id: postId },
      data: { reactionCount: { increment: 1 } },
    });
  });

  revalidatePath(`/communities/${post.community.slug}`);
  return { ok: true, emoji };
}

export async function togglePostBookmark(postId: string) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Please log in to bookmark posts." };

  const existing = await prisma.communityBookmark.findUnique({
    where: { postId_userId: { postId, userId } },
  });

  if (existing) {
    await prisma.communityBookmark.delete({ where: { id: existing.id } });
    return { ok: true, bookmarked: false };
  }

  await prisma.communityBookmark.create({ data: { postId, userId } });
  return { ok: true, bookmarked: true };
}

export async function createCommunityComment(rawInput: unknown) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Please log in to comment." };

  const rl = checkCommunityRateLimit(userId, "create_comment", 25, 10 * 60 * 1000);
  if (!rl.ok) return { error: `Commenting too fast. Try again in ${rl.retryAfterSec}s.` };

  const parsed = createCommentSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid comment." };
  }
  const { postId, parentId, content } = parsed.data;

  const post = await prisma.communityPost.findUnique({
    where: { id: postId },
    include: { community: { select: { id: true, slug: true, visibility: true } } },
  });
  if (!post) return { error: "Post not found." };

  const membership = await prisma.communityMember.findUnique({
    where: { communityId_userId: { communityId: post.communityId, userId } },
  });
  if (!membership || !canPostInCommunity(membership.role)) {
    return { error: "Join this community to comment." };
  }

  const comment = await prisma.$transaction(async (tx) => {
    const created = await tx.communityComment.create({
      data: {
        postId,
        authorId: userId,
        parentId: parentId || null,
        content: sanitizePlainText(content),
      },
    });
    await tx.communityPost.update({
      where: { id: postId },
      data: { commentCount: { increment: 1 } },
    });
    await tx.community.update({
      where: { id: post.communityId },
      data: { lastActivityAt: new Date() },
    });
    return created;
  });

  if (post.authorId !== userId) {
    await prisma.notification
      .create({
        data: {
          userId: post.authorId,
          message: `${session.user.name} commented on your post "${post.title.slice(0, 60)}".`,
          link: `/communities/${post.community.slug}`,
          category: "COMMUNITY",
          communityId: post.communityId,
        },
      })
      .catch(() => null);
  }

  revalidatePath(`/communities/${post.community.slug}`);
  return { ok: true, id: comment.id };
}

export async function deleteCommunityComment(commentId: string) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Unauthorized" };

  const comment = await prisma.communityComment.findUnique({
    where: { id: commentId },
    include: {
      post: {
        include: { community: { select: { id: true, slug: true } } },
      },
    },
  });
  if (!comment) return { error: "Comment not found." };

  const membership = await prisma.communityMember.findUnique({
    where: { communityId_userId: { communityId: comment.post.communityId, userId } },
  });
  if (comment.authorId !== userId && !canModerateCommunity(membership?.role)) {
    return { error: "You do not have permission to delete this comment." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.communityComment.delete({ where: { id: commentId } });
    await tx.communityPost.update({
      where: { id: comment.postId },
      data: { commentCount: { decrement: 1 } },
    });
  });

  revalidatePath(`/communities/${comment.post.community.slug}`);
  updateTag("communities");
  return { ok: true };
}

export async function voteInPoll(pollId: string, optionId: string) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Please log in to vote." };

  const poll = await prisma.communityPoll.findUnique({
    where: { id: pollId },
    include: {
      post: { include: { community: { select: { id: true, slug: true } } } },
      options: { select: { id: true } },
    },
  });
  if (!poll) return { error: "Poll not found." };
  if (poll.endsAt && poll.endsAt < new Date()) {
    return { error: "This poll has ended." };
  }
  if (!poll.options.some((o) => o.id === optionId)) {
    return { error: "Invalid poll option." };
  }

  const membership = await prisma.communityMember.findUnique({
    where: { communityId_userId: { communityId: poll.post.communityId, userId } },
  });
  if (!membership) return { error: "Join the community to vote in polls." };

  const existing = await prisma.communityPollVote.findUnique({
    where: { pollId_userId: { pollId, userId } },
  });
  if (existing) {
    if (existing.optionId === optionId) return { ok: true };
    // Allow switching vote atomically
    await prisma.$transaction(async (tx) => {
      await tx.communityPollOption.update({
        where: { id: existing.optionId },
        data: { voteCount: { decrement: 1 } },
      });
      await tx.communityPollVote.update({
        where: { id: existing.id },
        data: { optionId },
      });
      await tx.communityPollOption.update({
        where: { id: optionId },
        data: { voteCount: { increment: 1 } },
      });
    });
  } else {
    await prisma.$transaction(async (tx) => {
      await tx.communityPollVote.create({ data: { pollId, optionId, userId } });
      await tx.communityPollOption.update({
        where: { id: optionId },
        data: { voteCount: { increment: 1 } },
      });
    });
  }

  revalidatePath(`/communities/${poll.post.community.slug}`);
  return { ok: true };
}

export async function reportCommunityContent(rawInput: unknown) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Please log in to submit a report." };

  const rl = checkCommunityRateLimit(userId, "report_content", 10, 10 * 60 * 1000);
  if (!rl.ok) return { error: `Too many reports. Try again in ${rl.retryAfterSec}s.` };

  const parsed = reportContentSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid report." };
  }
  const data = parsed.data;
  if (!data.postId && !data.commentId) {
    return { error: "Please select a post or comment to report." };
  }

  await prisma.communityReport.create({
    data: {
      communityId: data.communityId,
      postId: data.postId || null,
      commentId: data.commentId || null,
      reporterId: userId,
      reason: sanitizePlainText(data.reason),
      details: data.details ? sanitizePlainText(data.details) : null,
      status: "PENDING",
    },
  });

  return { ok: true };
}

"use server";

import { randomUUID } from "crypto";
import { revalidatePath, updateTag } from "next/cache";
import type { CommunityMemberRole, ReportStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getRequestSession } from "@/lib/session-cache";
import {
  canLinkCommunityEvents,
  canManageAdmins,
  canManageCommunity,
  canModerateCommunity,
  sanitizePlainText,
  updateCommunitySchema,
} from "@/lib/communities";

export async function getCommunitySettingsData(slug: string) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "UNAUTHENTICATED" as const };

  const community = await prisma.community.findUnique({
    where: { slug },
    include: {
      members: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
              studentProfile: { select: { college: true, branch: true } },
            },
          },
        },
        orderBy: [{ role: "asc" }, { joinedAt: "asc" }],
      },
      joinRequests: {
        where: { status: "PENDING" },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
              studentProfile: { select: { college: true, branch: true, academicYear: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      reports: {
        where: { status: { in: ["PENDING", "REVIEWED"] } },
        include: {
          reporter: { select: { id: true, name: true } },
          post: { select: { id: true, title: true, content: true } },
          comment: { select: { id: true, content: true } },
        },
        orderBy: { createdAt: "desc" },
      },
      invitations: {
        where: { status: "PENDING" },
        orderBy: { createdAt: "desc" },
      },
      verificationRequests: {
        orderBy: { createdAt: "desc" },
        take: 3,
      },
      events: {
        include: {
          category: true,
          _count: { select: { registrations: true } },
        },
        orderBy: { date: "desc" },
      },
    },
  });

  if (!community) return { error: "NOT_FOUND" as const };

  const viewerMembership = community.members.find((m) => m.userId === userId);
  if (!viewerMembership || !canModerateCommunity(viewerMembership.role)) {
    return { error: "FORBIDDEN" as const };
  }

  // Analytics & linkable events (events owned by this user or super_admin)
  const [totalReactions, totalComments, totalPolls, linkableEvents] = await Promise.all([
    prisma.communityReaction.count({ where: { post: { communityId: community.id } } }),
    prisma.communityComment.count({ where: { post: { communityId: community.id } } }),
    prisma.communityPoll.count({ where: { post: { communityId: community.id } } }),
    canLinkCommunityEvents(viewerMembership.role)
      ? prisma.event.findMany({
          where: {
            OR: [{ organizerId: userId }, { communityId: community.id }],
            status: { in: ["PUBLISHED", "DRAFT", "COMPLETED"] },
          },
          select: {
            id: true,
            title: true,
            slug: true,
            date: true,
            status: true,
            communityId: true,
          },
          orderBy: { date: "desc" },
          take: 50,
        })
      : Promise.resolve([]),
  ]);

  return {
    community,
    viewerRole: viewerMembership.role,
    analytics: {
      memberCount: community.memberCount,
      postCount: community.postCount,
      totalReactions,
      totalComments,
      totalPolls,
      eventCount: community.events.length,
    },
    linkableEvents,
  };
}

export async function updateCommunitySettings(rawInput: unknown) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Unauthorized" };

  const parsed = updateCommunitySchema.safeParse(rawInput);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid settings." };
  }
  const data = parsed.data;

  const membership = await prisma.communityMember.findUnique({
    where: { communityId_userId: { communityId: data.communityId, userId } },
    include: { community: { select: { slug: true } } },
  });
  if (!canManageCommunity(membership?.role)) {
    return { error: "Only admins or owners can update community settings." };
  }

  await prisma.community.update({
    where: { id: data.communityId },
    data: {
      name: sanitizePlainText(data.name),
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
    },
  });

  revalidatePath(`/communities/${membership!.community.slug}`);
  revalidatePath(`/communities/${membership!.community.slug}/settings`);
  revalidatePath("/communities");
  updateTag("communities");
  return { ok: true };
}

export async function reviewJoinRequest(
  requestId: string,
  decision: "APPROVED" | "REJECTED"
) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Unauthorized" };

  const req = await prisma.communityJoinRequest.findUnique({
    where: { id: requestId },
    include: { community: { select: { id: true, name: true, slug: true } } },
  });
  if (!req || req.status !== "PENDING") return { error: "Request not found or already reviewed." };

  const membership = await prisma.communityMember.findUnique({
    where: { communityId_userId: { communityId: req.communityId, userId } },
  });
  if (!canModerateCommunity(membership?.role)) {
    return { error: "You do not have permission to review join requests." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.communityJoinRequest.update({
      where: { id: requestId },
      data: {
        status: decision,
        reviewedById: userId,
        reviewedAt: new Date(),
      },
    });

    if (decision === "APPROVED") {
      const exists = await tx.communityMember.findUnique({
        where: { communityId_userId: { communityId: req.communityId, userId: req.userId } },
      });
      if (!exists) {
        await tx.communityMember.create({
          data: { communityId: req.communityId, userId: req.userId, role: "MEMBER" },
        });
        await tx.community.update({
          where: { id: req.communityId },
          data: { memberCount: { increment: 1 }, lastActivityAt: new Date() },
        });
      }
    }

    await tx.notification.create({
      data: {
        userId: req.userId,
        message:
          decision === "APPROVED"
            ? `Your request to join ${req.community.name} was approved!`
            : `Your request to join ${req.community.name} was declined.`,
        link: `/communities/${req.community.slug}`,
        category: "COMMUNITY",
        communityId: req.communityId,
      },
    });
  });

  revalidatePath(`/communities/${req.community.slug}`);
  revalidatePath(`/communities/${req.community.slug}/settings`);
  revalidatePath("/my-communities");
  return { ok: true };
}

export async function updateMemberRole(
  communityId: string,
  targetUserId: string,
  newRole: Exclude<CommunityMemberRole, "OWNER">
) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Unauthorized" };
  if (targetUserId === userId) return { error: "You cannot change your own role here." };

  const [actor, target, community] = await Promise.all([
    prisma.communityMember.findUnique({
      where: { communityId_userId: { communityId, userId } },
    }),
    prisma.communityMember.findUnique({
      where: { communityId_userId: { communityId, userId: targetUserId } },
    }),
    prisma.community.findUnique({ where: { id: communityId }, select: { slug: true, name: true } }),
  ]);

  if (!actor || !target || !community) return { error: "Member not found." };
  if (target.role === "OWNER") return { error: "Cannot change the owner's role." };

  // Only OWNER can promote/demote ADMIN
  if (newRole === "ADMIN" || target.role === "ADMIN") {
    if (!canManageAdmins(actor.role)) {
      return { error: "Only the community owner can manage admins." };
    }
  } else if (!canManageCommunity(actor.role)) {
    return { error: "Only admins and owners can change member roles." };
  }

  await prisma.communityMember.update({
    where: { communityId_userId: { communityId, userId: targetUserId } },
    data: { role: newRole },
  });

  await prisma.notification
    .create({
      data: {
        userId: targetUserId,
        message: `Your role in ${community.name} was updated to ${newRole}.`,
        link: `/communities/${community.slug}`,
        category: "COMMUNITY",
        communityId,
      },
    })
    .catch(() => null);

  revalidatePath(`/communities/${community.slug}`);
  revalidatePath(`/communities/${community.slug}/settings`);
  return { ok: true };
}

export async function transferOwnership(communityId: string, newOwnerUserId: string) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Unauthorized" };
  if (newOwnerUserId === userId) return { error: "You already own this community." };

  const [actor, target, community] = await Promise.all([
    prisma.communityMember.findUnique({
      where: { communityId_userId: { communityId, userId } },
    }),
    prisma.communityMember.findUnique({
      where: { communityId_userId: { communityId, userId: newOwnerUserId } },
    }),
    prisma.community.findUnique({ where: { id: communityId }, select: { slug: true } }),
  ]);

  if (!actor || actor.role !== "OWNER") {
    return { error: "Only the current owner can transfer ownership." };
  }
  if (!target || !community) {
    return { error: "Target member not found in this community." };
  }

  await prisma.$transaction([
    prisma.communityMember.update({
      where: { communityId_userId: { communityId, userId: newOwnerUserId } },
      data: { role: "OWNER" },
    }),
    prisma.communityMember.update({
      where: { communityId_userId: { communityId, userId } },
      data: { role: "ADMIN" },
    }),
  ]);

  revalidatePath(`/communities/${community.slug}`);
  revalidatePath(`/communities/${community.slug}/settings`);
  return { ok: true };
}

export async function removeCommunityMember(communityId: string, targetUserId: string) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Unauthorized" };
  if (targetUserId === userId) return { error: "Use Leave Community instead." };

  const [actor, target, community] = await Promise.all([
    prisma.communityMember.findUnique({
      where: { communityId_userId: { communityId, userId } },
    }),
    prisma.communityMember.findUnique({
      where: { communityId_userId: { communityId, userId: targetUserId } },
    }),
    prisma.community.findUnique({ where: { id: communityId }, select: { slug: true } }),
  ]);

  if (!actor || !target || !community) return { error: "Member not found." };
  if (target.role === "OWNER") return { error: "Cannot remove the community owner." };
  if (target.role === "ADMIN" && actor.role !== "OWNER") {
    return { error: "Only the owner can remove an admin." };
  }
  if (!canManageCommunity(actor.role)) {
    return { error: "Insufficient permissions." };
  }

  await prisma.$transaction([
    prisma.communityMember.delete({
      where: { communityId_userId: { communityId, userId: targetUserId } },
    }),
    prisma.community.update({
      where: { id: communityId },
      data: { memberCount: { decrement: 1 } },
    }),
  ]);

  revalidatePath(`/communities/${community.slug}`);
  revalidatePath(`/communities/${community.slug}/settings`);
  return { ok: true };
}

export async function inviteToCommunity(communityId: string, inviteeEmail: string) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Unauthorized" };

  const email = inviteeEmail.trim().toLowerCase();
  if (!email || !email.includes("@")) return { error: "Please enter a valid email address." };

  const actor = await prisma.communityMember.findUnique({
    where: { communityId_userId: { communityId, userId } },
    include: { community: { select: { id: true, name: true, slug: true } } },
  });
  if (!canManageCommunity(actor?.role)) {
    return { error: "Only admins and owners can send invitations." };
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingUser) {
    const alreadyMember = await prisma.communityMember.findUnique({
      where: { communityId_userId: { communityId, userId: existingUser.id } },
    });
    if (alreadyMember) return { error: "This user is already a member." };
  }

  const token = randomUUID();
  const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

  await prisma.communityInvitation.upsert({
    where: { communityId_inviteeEmail: { communityId, inviteeEmail: email } },
    update: { token, inviterId: userId, status: "PENDING", expiresAt },
    create: {
      communityId,
      inviterId: userId,
      inviteeEmail: email,
      inviteeUserId: existingUser?.id ?? null,
      token,
      expiresAt,
      status: "PENDING",
    },
  });

  if (existingUser) {
    await prisma.notification.create({
      data: {
        userId: existingUser.id,
        message: `You were invited to join ${actor!.community.name}.`,
        link: `/communities/${actor!.community.slug}?invite=${token}`,
        category: "COMMUNITY",
        communityId,
      },
    });
  }

  revalidatePath(`/communities/${actor!.community.slug}/settings`);
  return { ok: true, invitePath: `/communities/${actor!.community.slug}?invite=${token}` };
}

export async function reviewCommunityReport(
  reportId: string,
  status: ReportStatus,
  resolutionNote?: string
) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Unauthorized" };

  const report = await prisma.communityReport.findUnique({
    where: { id: reportId },
    include: { community: { select: { slug: true } } },
  });
  if (!report) return { error: "Report not found." };

  const actor = await prisma.communityMember.findUnique({
    where: { communityId_userId: { communityId: report.communityId, userId } },
  });
  if (!canModerateCommunity(actor?.role)) {
    return { error: "Only moderators and admins can review reports." };
  }

  await prisma.communityReport.update({
    where: { id: reportId },
    data: {
      status,
      reviewedById: userId,
      resolutionNote: resolutionNote ? sanitizePlainText(resolutionNote) : null,
    },
  });

  revalidatePath(`/communities/${report.community.slug}/settings`);
  return { ok: true };
}

export async function toggleCommunityEventLink(
  communityId: string,
  eventId: string,
  link: boolean
) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Unauthorized" };

  const [actor, user, event, community] = await Promise.all([
    prisma.communityMember.findUnique({
      where: { communityId_userId: { communityId, userId } },
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { role: true } }),
    prisma.event.findUnique({
      where: { id: eventId },
      select: { id: true, title: true, slug: true, organizerId: true, communityId: true },
    }),
    prisma.community.findUnique({ where: { id: communityId }, select: { slug: true } }),
  ]);

  if (!canLinkCommunityEvents(actor?.role) || !community || !event) {
    return { error: "Not authorized to manage events for this community." };
  }

  if (event.organizerId !== userId && user?.role !== "SUPER_ADMIN") {
    return { error: "You can only link events that you organize." };
  }

  await prisma.event.update({
    where: { id: eventId },
    data: { communityId: link ? communityId : null },
  });

  revalidatePath(`/communities/${community.slug}`);
  revalidatePath(`/communities/${community.slug}/settings`);
  return { ok: true };
}

export async function submitVerificationRequest(input: {
  communityId: string;
  organizationName: string;
  roleTitle: string;
  officialEmail?: string;
  documentUrl?: string;
  notes?: string;
}) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Unauthorized" };

  const actor = await prisma.communityMember.findUnique({
    where: { communityId_userId: { communityId: input.communityId, userId } },
    include: { community: { select: { slug: true, isVerified: true } } },
  });
  if (!canManageCommunity(actor?.role)) {
    return { error: "Only admins and owners can request verification." };
  }
  if (actor!.community.isVerified) {
    return { error: "This community is already verified." };
  }

  await prisma.communityVerificationRequest.create({
    data: {
      communityId: input.communityId,
      requesterId: userId,
      organizationName: sanitizePlainText(input.organizationName),
      roleTitle: sanitizePlainText(input.roleTitle),
      officialEmail: input.officialEmail?.trim() || null,
      documentUrl: input.documentUrl?.trim() || null,
      notes: input.notes ? sanitizePlainText(input.notes) : null,
      status: "PENDING",
    },
  });

  revalidatePath(`/communities/${actor!.community.slug}/settings`);
  return { ok: true };
}

export async function deleteCommunity(communityId: string) {
  const session = await getRequestSession();
  const userId = session?.user?.id;
  if (!userId) return { error: "Unauthorized" };

  const actor = await prisma.communityMember.findUnique({
    where: { communityId_userId: { communityId, userId } },
  });
  if (actor?.role !== "OWNER") {
    return { error: "Only the community owner can delete this community." };
  }

  await prisma.community.delete({ where: { id: communityId } });
  revalidatePath("/communities");
  revalidatePath("/my-communities");
  revalidatePath("/sitemap.xml");
  updateTag("communities");
  return { ok: true };
}

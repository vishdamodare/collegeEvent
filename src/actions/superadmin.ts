"use server";

import { revalidatePath } from "next/cache";
import { EventStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/superadmin";
import { sendInquiryReplyEmail } from "@/lib/email";
import { invalidateSearchCache } from "@/lib/search-index";

const ORGANIZER_STATUSES = ["PENDING", "APPROVED", "REJECTED", "BLOCKED"] as const;
type OrganizerStatus = (typeof ORGANIZER_STATUSES)[number];
const INQUIRY_STATUSES = ["NEW", "READ", "REPLIED", "RESOLVED"] as const;
type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

const ORGANIZER_MESSAGES: Record<OrganizerStatus, string> = {
  APPROVED: "Your organizer account has been approved. You can now create and manage events. Open the College page in the menu to add your logo, photo and details.",
  REJECTED: "Your organizer application was not approved. Please contact support if you think this is a mistake.",
  BLOCKED: "Your organizer account has been suspended. Please contact support.",
  PENDING: "Your organizer account is back under review.",
};

/** Approve / reject / block / reinstate an organizer. Only super admins (checked against the DB). */
export async function setOrganizerStatus(userId: string, status: string) {
  let admin;
  try {
    admin = await requireSuperAdmin("throw");
  } catch {
    return { error: "Not allowed." };
  }
  if (!ORGANIZER_STATUSES.includes(status as OrganizerStatus)) return { error: "Invalid status." };
  const next = status as OrganizerStatus;

  try {
    const profile = await prisma.organizerProfile.findUnique({
      where: { userId },
      select: { id: true, college: true, approvalTarget: true },
    });
    if (!profile) return { error: "Organizer not found." };
    if (profile.approvalTarget === "COLLEGE_ADMIN") {
      return { error: "Access requests for existing colleges are managed by that college's admin, not Super Admin." };
    }

    // Approving an organizer is what makes their college's page and card go live: make sure it's a registered college
    if (next === "APPROVED") {
      const name = profile.college.trim().replace(/\s+/g, " ");
      const exists = await prisma.college.findFirst({ where: { name: { equals: name, mode: "insensitive" } }, select: { id: true } });
      if (!exists && name) await prisma.college.create({ data: { name } });
    }

    await prisma.$transaction([
      prisma.organizerProfile.update({
        where: { userId },
        data: {
          verificationStatus: next,
          approvedBy: next === "APPROVED" ? admin.id : null,
          approvedAt: next === "APPROVED" ? new Date() : null,
        },
      }),
      prisma.notification.create({ data: { userId, message: ORGANIZER_MESSAGES[next] } }),
    ]);
    revalidatePath("/superadmin", "layout");
    revalidatePath("/colleges", "layout");
    invalidateSearchCache();
    return { success: true };
  } catch (err) {
    console.error("setOrganizerStatus failed:", err);
    return { error: "Could not update the organizer. Please try again." };
  }
}

/** Publish / unpublish (archive) / cancel any event on the platform. */
export async function setEventStatus(eventId: string, status: string) {
  try {
    await requireSuperAdmin("throw");
  } catch {
    return { error: "Not allowed." };
  }
  if (!Object.values(EventStatus).includes(status as EventStatus)) return { error: "Invalid status." };

  try {
    const event = await prisma.event.update({
      where: { id: eventId },
      data: { status: status as EventStatus },
      select: { title: true, organizerId: true },
    });
    if (status === "ARCHIVED" || status === "CANCELLED") {
      await prisma.notification.create({
        data: { userId: event.organizerId, message: `Your event "${event.title}" was ${status === "ARCHIVED" ? "unpublished" : "cancelled"} by the platform team.` },
      });
    }
    revalidatePath("/superadmin", "layout");
    revalidatePath("/events");
    revalidatePath("/");
    invalidateSearchCache();
    return { success: true };
  } catch (err) {
    console.error("setEventStatus failed:", err);
    return { error: "Could not update the event. Please try again." };
  }
}

/** Permanently delete an event and everything attached to it (registrations, tickets). Irreversible. */
export async function deleteEventAsSuperAdmin(eventId: string) {
  try {
    await requireSuperAdmin("throw");
  } catch {
    return { error: "Not allowed." };
  }
  try {
    await prisma.event.delete({ where: { id: eventId } });
    revalidatePath("/superadmin", "layout");
    revalidatePath("/events");
    revalidatePath("/");
    invalidateSearchCache();
    return { success: true };
  } catch (err) {
    console.error("deleteEventAsSuperAdmin failed:", err);
    return { error: "Could not delete the event." };
  }
}

/** Mark a homepage contact inquiry as NEW / READ / RESOLVED. */
export async function setInquiryStatus(inquiryId: string, status: string) {
  try {
    await requireSuperAdmin("throw");
  } catch {
    return { error: "Not allowed." };
  }
  if (!INQUIRY_STATUSES.includes(status as InquiryStatus)) return { error: "Invalid status." };

  try {
    await prisma.inquiry.update({
      where: { id: inquiryId },
      data: { status },
    });
    revalidatePath("/superadmin", "layout");
    revalidatePath("/colleges", "layout");
    invalidateSearchCache();
    return { success: true };
  } catch (err) {
    console.error("setInquiryStatus failed:", err);
    return { error: "Could not update the inquiry." };
  }
}

/** Email a reply to the person who sent a homepage inquiry, then mark it REPLIED (a RESOLVED one stays resolved). */
export async function replyToInquiry(inquiryId: string, message: string) {
  try {
    await requireSuperAdmin("throw");
  } catch {
    return { error: "Not allowed." };
  }
  const reply = (message ?? "").trim();
  if (reply.length < 2) return { error: "Write a reply first." };
  if (reply.length > 5000) return { error: "Reply is too long (max 5000 characters)." };

  try {
    const inq = await prisma.inquiry.findUnique({ where: { id: inquiryId } });
    if (!inq) return { error: "Inquiry not found." };

    const sent = await sendInquiryReplyEmail({ to: inq.email, name: inq.name, subject: inq.subject, reply, original: inq.message });
    if (!sent.success) return { error: "The email could not be sent. Nothing was changed, so please try again." };

    if (inq.status !== "RESOLVED") await prisma.inquiry.update({ where: { id: inquiryId }, data: { status: "REPLIED" } });
    revalidatePath("/superadmin", "layout");
    revalidatePath("/colleges", "layout");
    invalidateSearchCache();
    return { success: true };
  } catch (err) {
    console.error("replyToInquiry failed:", err);
    return { error: "Could not send the reply." };
  }
}

/** Permanently delete a homepage contact inquiry. */
export async function deleteInquiryAsSuperAdmin(inquiryId: string) {
  try {
    await requireSuperAdmin("throw");
  } catch {
    return { error: "Not allowed." };
  }
  try {
    await prisma.inquiry.delete({ where: { id: inquiryId } });
    revalidatePath("/superadmin", "layout");
    revalidatePath("/colleges", "layout");
    invalidateSearchCache();
    return { success: true };
  } catch (err) {
    console.error("deleteInquiryAsSuperAdmin failed:", err);
    return { error: "Could not delete the inquiry." };
  }
}

/** Register a college so organizers can sign up under it. Super admin only. */
export async function registerCollege(name: string) {
  try {
    await requireSuperAdmin("throw");
  } catch {
    return { error: "Not allowed." };
  }
  const clean = name.trim().replace(/\s+/g, " ");
  if (clean.length < 3 || clean.length > 150) return { error: "Enter the college's full name (3–150 characters)." };
  try {
    const dupe = await prisma.college.findFirst({ where: { name: { equals: clean, mode: "insensitive" } }, select: { id: true } });
    if (dupe) return { error: "This college is already registered." };
    await prisma.college.create({ data: { name: clean } });
    revalidatePath("/superadmin", "layout");
    revalidatePath("/colleges", "layout");
    invalidateSearchCache();
    return { success: true };
  } catch (err) {
    console.error("registerCollege failed:", err);
    return { error: "Could not register the college. Please try again." };
  }
}

const REVALIDATE_PUBLIC = () => {
  revalidatePath("/superadmin", "layout");
  revalidatePath("/colleges", "layout");
  revalidatePath("/events");
  revalidatePath("/");
  invalidateSearchCache();
};

/** Hide or unhide a college from public listings (/colleges, search, signup dropdown) without deleting its data. */
export async function toggleCollegeHidden(collegeId: string, hide: boolean) {
  try {
    await requireSuperAdmin("throw");
  } catch {
    return { error: "Not allowed." };
  }
  try {
    await prisma.college.update({
      where: { id: collegeId },
      data: { isHidden: hide },
    });
    REVALIDATE_PUBLIC();
    return { success: true };
  } catch (err) {
    console.error("toggleCollegeHidden failed:", err);
    return { error: "Could not update college visibility." };
  }
}

/** Rename a college everywhere: the College record and every organizer profile that uses the old name (so its public page keeps working). */
export async function renameCollege(collegeId: string, name: string) {
  try {
    await requireSuperAdmin("throw");
  } catch {
    return { error: "Not allowed." };
  }
  const clean = name.trim().replace(/\s+/g, " ");
  if (clean.length < 3 || clean.length > 150) return { error: "Enter the college's full name (3–150 characters)." };
  try {
    const college = await prisma.college.findUnique({ where: { id: collegeId }, select: { name: true } });
    if (!college) return { error: "College not found." };
    const dupe = await prisma.college.findFirst({ where: { name: { equals: clean, mode: "insensitive" }, NOT: { id: collegeId } }, select: { id: true } });
    if (dupe) return { error: "Another college already has this name." };
    await prisma.$transaction([
      prisma.college.update({ where: { id: collegeId }, data: { name: clean } }),
      prisma.organizerProfile.updateMany({ where: { college: { equals: college.name, mode: "insensitive" } }, data: { college: clean } }),
    ]);
    REVALIDATE_PUBLIC();
    return { success: true };
  } catch (err) {
    console.error("renameCollege failed:", err);
    return { error: "Could not rename the college." };
  }
}

/**
 * Permanently delete a college: its public page and card, its organizer accounts, and (through them) their events,
 * registrations and tickets. Super admin accounts are never touched. Irreversible.
 */
export async function deleteCollege(collegeId: string) {
  try {
    await requireSuperAdmin("throw");
  } catch {
    return { error: "Not allowed." };
  }
  try {
    const college = await prisma.college.findUnique({ where: { id: collegeId }, select: { name: true } });
    if (!college) return { error: "College not found." };
    const organizers = await prisma.organizerProfile.findMany({
      where: { college: { equals: college.name, mode: "insensitive" }, user: { role: "ORGANIZER" } },
      select: { userId: true },
    });
    await prisma.$transaction([
      prisma.user.deleteMany({ where: { id: { in: organizers.map((o) => o.userId) }, role: "ORGANIZER" } }),
      prisma.college.delete({ where: { id: collegeId } }),
    ]);
    REVALIDATE_PUBLIC();
    return { success: true };
  } catch (err) {
    console.error("deleteCollege failed:", err);
    return { error: "Could not delete the college." };
  }
}

/** Permanently delete one organizer account with its events, registrations and tickets. Never a super admin, never yourself. */
export async function deleteOrganizer(userId: string) {
  let admin;
  try {
    admin = await requireSuperAdmin("throw");
  } catch {
    return { error: "Not allowed." };
  }
  if (userId === admin.id) return { error: "You can't delete your own account." };
  try {
    const { count } = await prisma.user.deleteMany({ where: { id: userId, role: "ORGANIZER" } });
    if (!count) return { error: "Organizer not found." };
    REVALIDATE_PUBLIC();
    return { success: true };
  } catch (err) {
    console.error("deleteOrganizer failed:", err);
    return { error: "Could not delete the organizer." };
  }
}

const emailOk = (e: string) => /^\S+@\S+$/.test(e.trim());

/** Looks a person up by the exact email the super admin typed and says what deleting them would wipe. Super admin only. */
export async function neuclerLookup(email: string) {
  try {
    await requireSuperAdmin("throw");
  } catch {
    return { error: "Not allowed." };
  }
  if (!emailOk(email)) return { error: "Enter a full email address." };
  const u = await prisma.user.findFirst({
    where: { email: { equals: email.trim(), mode: "insensitive" } },
    select: {
      id: true, name: true, email: true, role: true,
      _count: { select: { events: true } },
      studentProfile: { select: { _count: { select: { registrations: true } } } },
    },
  });
  if (!u) return { error: "No user or organizer has that email." };
  if (u.role === "SUPER_ADMIN") return { error: "Super admin accounts can't be deleted here." };
  const eventRegs = u.role === "ORGANIZER" ? await prisma.registration.count({ where: { event: { organizerId: u.id } } }) : 0;
  return {
    name: u.name, email: u.email, role: u.role,
    events: u._count.events,
    registrations: (u.studentProfile?._count.registrations ?? 0) + eventRegs,
  };
}

/**
 * "Neucler": permanently delete the student or organizer whose exact email the super admin typed, and everything hanging off them.
 * Super admin only, checked in the DB. Never yourself or another super admin.
 * Deleting an organizer cascades to their events, and from there to those events' registrations and tickets.
 */
export async function neuclerDeleteUser(email: string) {
  let admin;
  try {
    admin = await requireSuperAdmin("throw");
  } catch {
    return { error: "Not allowed." };
  }
  if (!emailOk(email)) return { error: "Enter a full email address." };
  try {
    const u = await prisma.user.findFirst({ where: { email: { equals: email.trim(), mode: "insensitive" } }, select: { id: true, role: true } });
    if (!u) return { error: "No user or organizer has that email." };
    if (u.id === admin.id) return { error: "You can't delete your own account." };
    if (u.role === "SUPER_ADMIN") return { error: "Super admin accounts can't be deleted here." };
    await prisma.user.delete({ where: { id: u.id } });
    console.warn(`[neucler] super admin ${admin.id} deleted ${u.role} ${u.id}`);
    revalidatePath("/superadmin", "layout");
    revalidatePath("/events");
    invalidateSearchCache();
    return { success: true };
  } catch (err) {
    console.error("neuclerDeleteUser failed:", err);
    return { error: "Could not delete this user (they may have records that block deletion)." };
  }
}

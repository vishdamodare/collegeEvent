"use server";

import { fuzzyRank } from "@/lib/fuzzy";
import { prisma } from "@/lib/prisma";
import { getAdminUser } from "@/lib/admin-auth";
import { notifySearchEngines } from "@/lib/indexnow";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { EventStatus, UserRole, RegistrationStatus, Prisma } from "@prisma/client";
import { z } from "zod";
import { revalidatePath, updateTag } from "next/cache";
import { invalidateSearchCache } from "@/lib/search-index";
import { isImageUrl } from "@/utils/imageUrl";
import { sendCertificateIssuedEmail, sendTeamInviteEmail, sendTicketConfirmationEmail } from "@/lib/email";
import { appUrl } from "@/lib/app-url";
import { can, deny, INVITE_ROLES, ROLE_LABEL, ROLE_SUMMARY, type TeamLevel } from "@/lib/teamAccess";
import { createInviteToken, deleteInviteToken, resendWaitSeconds } from "@/lib/teamInvite";

// Helper to get the signed-in person and whose console they are acting in.
// `ownerId` is the organizer every query must be scoped to: the person's own id, or, for an accepted team member, the owner's id.
// `level` is what they may do there (see lib/teamAccess.ts). Mutating actions must call deny(user.level, perm).
async function getAuthenticatedAdmin() {
  // Cached per request (shared with admin/layout.tsx); role, approval and team membership are read from the DB, not the session cookie cache
  const { session, user: db, access } = await getAdminUser();
  const user = session?.user;
  if (!user || !db || !access) throw new Error("Unauthorized access");
  return {
    ...user,
    role: db.role,
    ownerId: access.ownerId,
    ownerName: access.ownerName,
    ownerEmail: access.ownerEmail,
    ownerProfile: access.ownerProfile,
    level: access.level as TeamLevel,
    isTeam: access.isTeam,
  };
}

// ─── Dashboard Stats ──────────────────────────────────────────────────────────

export async function getAdminDashboardStats() {
  const user = await getAuthenticatedAdmin();
  const now = new Date();
  const mine = { event: { organizerId: user.ownerId } };
  const active = { status: { not: RegistrationStatus.CANCELLED } };

  const [totalEvents, upcomingEvents, draftEvents, totalRegistrations, checkedInTotal, nextEventRaw, recentRegistrationsRaw] = await Promise.all([
    prisma.event.count({ where: { organizerId: user.ownerId } }),
    prisma.event.count({ where: { organizerId: user.ownerId, status: EventStatus.PUBLISHED, date: { gte: now } } }),
    prisma.event.count({ where: { organizerId: user.ownerId, status: EventStatus.DRAFT } }),
    prisma.registration.count({ where: { ...mine, ...active } }),
    prisma.registration.count({ where: { ...mine, checkedIn: true } }),
    // The event the organizer should be thinking about right now
    prisma.event.findFirst({
      where: { organizerId: user.ownerId, status: EventStatus.PUBLISHED, date: { gte: now } },
      orderBy: { date: "asc" },
      select: {
        id: true,
        title: true,
        slug: true,
        date: true,
        location: true,
        capacity: true,
        _count: { select: { registrations: { where: active } } },
      },
    }),
    prisma.registration.findMany({
      where: mine,
      select: {
        id: true,
        registeredAt: true,
        status: true,
        checkedIn: true,
        student: { select: { college: true, user: { select: { name: true } } } },
        event: { select: { title: true } },
      },
      orderBy: { registeredAt: "desc" },
      take: 6,
    }),
  ]);

  const nextEventCheckedIn = nextEventRaw
    ? await prisma.registration.count({ where: { eventId: nextEventRaw.id, checkedIn: true } })
    : 0;

  return {
    quickStats: { totalEvents, upcomingEvents, draftEvents, totalRegistrations, checkedInTotal, pendingCheckIns: Math.max(0, totalRegistrations - checkedInTotal) },
    nextEvent: nextEventRaw && {
      id: nextEventRaw.id,
      title: nextEventRaw.title,
      slug: nextEventRaw.slug,
      date: nextEventRaw.date.toISOString(),
      location: nextEventRaw.location,
      capacity: nextEventRaw.capacity,
      registered: nextEventRaw._count.registrations,
      checkedIn: nextEventCheckedIn,
    },
    recentRegistrations: recentRegistrationsRaw.map((reg) => ({
      id: reg.id,
      participantName: reg.student.user.name || "Student",
      college: reg.student.college,
      eventName: reg.event.title,
      registeredAt: reg.registeredAt.toISOString(),
      checkedIn: reg.checkedIn,
      cancelled: reg.status === RegistrationStatus.CANCELLED,
    })),
  };
}

// ─── Event CRUD ──────────────────────────────────────────────────────────────

const eventFormSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  categoryId: z.string().min(1, "Category is required"),
  date: z.coerce.date(),
  location: z.string().min(3, "Location/Venue is required"),
  capacity: z.coerce.number().int().min(1, "Capacity must be at least 1"),
  status: z.nativeEnum(EventStatus).default(EventStatus.DRAFT),
  imageUrl: z.string().refine(isImageUrl, "Banner must be a direct https link to an image (jpg, png, webp…)").or(z.literal("")).optional().nullable(),
  // Optional EventWizard extras — the simple EventForm omits them
  eventType: z.enum(["INDIVIDUAL", "TEAM"]).optional(),
  teamMinSize: z.coerce.number().int().min(1).optional(),
  teamMaxSize: z.coerce.number().int().min(1).optional(),
  additionalQuestions: z.array(z.any()).optional(),
  galleryUrls: z.array(z.string().url()).optional(),
  details: z.record(z.string(), z.any()).optional(),
});

export type EventFormData = z.infer<typeof eventFormSchema>;

// Wizard-only columns; undefined keys are skipped by Prisma so EventForm edits keep them
function wizardFields(d: EventFormData) {
  return {
    eventType: d.eventType,
    teamMinSize: d.teamMinSize,
    teamMaxSize: d.teamMaxSize,
    additionalQuestions: d.additionalQuestions,
    details: d.details,
  };
}

async function syncGallery(eventId: string, urls?: string[]) {
  if (!urls) return;
  urls = urls.filter(isImageUrl);
  await prisma.eventImage.deleteMany({ where: { eventId, isHero: false } });
  if (urls.length) {
    await prisma.eventImage.createMany({ data: urls.map((url) => ({ eventId, url, isHero: false })) });
  }
}

// Helper to generate unique slug
async function generateUniqueSlug(title: string, currentId?: string): Promise<string> {
  let baseSlug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  if (!baseSlug) baseSlug = "event";

  let slug = baseSlug;
  let counter = 1;

  while (true) {
    const existing = await prisma.event.findFirst({
      where: {
        slug,
        ...(currentId ? { id: { not: currentId } } : {}),
      },
    });

    if (!existing) break;
    counter++;
    slug = `${baseSlug}-${counter}`;
  }

  return slug;
}

export async function createEvent(data: EventFormData) {
  const user = await getAuthenticatedAdmin();
  const denied = deny(user.level, "events:write");
  if (denied) return { error: denied.error };

  const parsed = eventFormSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  try {
    // Resolve categoryId: if it looks like a UUID, use it directly.
    // Otherwise, treat it as a name/slug and upsert the category.
    let categoryId = parsed.data.categoryId;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(categoryId);
    if (!isUuid) {
      const name = categoryId;
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
      const cat = await prisma.category.upsert({
        where: { slug },
        update: {},
        create: { name, slug, icon: slug, description: `${name} events`, color: "#DC2229" },
      });
      categoryId = cat.id;
    }

    const slug = await generateUniqueSlug(parsed.data.title);

    const event = await prisma.event.create({
      data: {
        title: parsed.data.title,
        slug,
        description: parsed.data.description,
        date: parsed.data.date,
        location: parsed.data.location,
        capacity: parsed.data.capacity,
        status: parsed.data.status,
        organizerId: user.ownerId,
        categoryId,
        ...wizardFields(parsed.data),
        ...(parsed.data.imageUrl
          ? {
              images: {
                create: {
                  url: parsed.data.imageUrl,
                  isHero: true,
                },
              },
            }
          : {}),
      },
    });

    await syncGallery(event.id, parsed.data.galleryUrls);

    revalidatePath("/admin/events");
    revalidatePath("/");
    invalidateSearchCache();
    if (event.status === EventStatus.PUBLISHED) notifySearchEngines([`/events/${event.slug}`, "/events"]);
    return { success: true, event };
  } catch (err) {
    console.error("Failed to create event:", err);
    return { error: "Failed to create event. Please try again." };
  }
}

export async function updateEvent(id: string, data: EventFormData) {
  const user = await getAuthenticatedAdmin();
  const denied = deny(user.level, "events:write");
  if (denied) return { error: denied.error };

  const parsed = eventFormSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  // Ensure owner or authorized admin
  const isSuperAdmin = user.role === UserRole.SUPER_ADMIN;
  const existingEvent = await prisma.event.findUnique({
    where: { id },
  });

  if (!existingEvent) {
    return { error: "Event not found" };
  }

  if (!isSuperAdmin && existingEvent.organizerId !== user.ownerId) {
    return { error: "You are not authorized to edit this event" };
  }

  try {
    // Resolve categoryId: if not a UUID, upsert by slug/name
    let categoryId = parsed.data.categoryId;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(categoryId);
    if (!isUuid) {
      const name = categoryId;
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
      const cat = await prisma.category.upsert({
        where: { slug },
        update: {},
        create: { name, slug, icon: slug, description: `${name} events`, color: "#DC2229" },
      });
      categoryId = cat.id;
    }

    const slug = await generateUniqueSlug(parsed.data.title, id);

    await prisma.event.update({
      where: { id },
      data: {
        title: parsed.data.title,
        slug,
        description: parsed.data.description,
        date: parsed.data.date,
        location: parsed.data.location,
        capacity: parsed.data.capacity,
        status: parsed.data.status,
        categoryId,
        ...wizardFields(parsed.data),
      },
    });

    await syncGallery(id, parsed.data.galleryUrls);

    if (parsed.data.imageUrl) {
      // Upsert hero image
      const hero = await prisma.eventImage.findFirst({
        where: { eventId: id, isHero: true },
      });
      if (hero) {
        await prisma.eventImage.update({
          where: { id: hero.id },
          data: { url: parsed.data.imageUrl },
        });
      } else {
        await prisma.eventImage.create({
          data: { eventId: id, url: parsed.data.imageUrl, isHero: true },
        });
      }
    }

    revalidatePath(`/admin/events/${id}`);
    revalidatePath(`/admin/events/${id}/edit`);
    revalidatePath(`/admin/events/edit/${id}`);
    revalidatePath(`/events/${slug}`);
    revalidatePath("/admin/events");
    revalidatePath("/");
    updateTag("events");
    invalidateSearchCache();
    // Public before or after the edit: engines should recrawl (and drop the old URL if the slug changed)
    const isPublic = (s: EventStatus) => s === EventStatus.PUBLISHED || s === EventStatus.COMPLETED;
    if (isPublic(parsed.data.status) || isPublic(existingEvent.status)) {
      notifySearchEngines([`/events/${slug}`, `/events/${existingEvent.slug}`, "/events"]);
    }
    return { success: true };
  } catch (err) {
    console.error("Failed to update event:", err);
    return { error: "Failed to update event. Please try again." };
  }
}

export async function duplicateEvent(id: string) {
  const user = await getAuthenticatedAdmin();
  const denied = deny(user.level, "events:write");
  if (denied) return { error: denied.error };

  const event = await prisma.event.findFirst({
    where: { id, organizerId: user.ownerId },
    include: { images: true },
    omit: { details: false },
  });

  if (!event) {
    return { error: "Event not found" };
  }

  try {
    const newTitle = `Copy of ${event.title}`;
    const slug = await generateUniqueSlug(newTitle);

    const newEvent = await prisma.event.create({
      data: {
        title: newTitle,
        slug,
        description: event.description,
        date: event.date,
        location: event.location,
        capacity: event.capacity,
        status: EventStatus.DRAFT,
        organizerId: user.ownerId,
        categoryId: event.categoryId,
        eventType: event.eventType,
        teamMinSize: event.teamMinSize,
        teamMaxSize: event.teamMaxSize,
        additionalQuestions: event.additionalQuestions ?? undefined,
        details: event.details ?? undefined,
        images: {
          create: event.images.map((img) => ({
            url: img.url,
            isHero: img.isHero,
          })),
        },
      },
    });

    revalidatePath("/admin/events");
    return { success: true, event: newEvent };
  } catch (err) {
    console.error("Failed to duplicate event:", err);
    return { error: "Failed to duplicate event." };
  }
}

export async function deleteEvent(id: string) {
  const user = await getAuthenticatedAdmin();

  // ONLY SUPER_ADMIN is allowed to permanently delete events
  if (user.role !== UserRole.SUPER_ADMIN) {
    return { error: "Only system super admins can permanently delete events." };
  }

  try {
    const removed = await prisma.event.delete({ where: { id } });
    revalidatePath("/admin/events");
    revalidatePath("/");
    invalidateSearchCache();
    notifySearchEngines([`/events/${removed.slug}`, "/events"]); // now a 404: lets engines drop it quickly
    return { success: true };
  } catch (err) {
    console.error("Failed to delete event:", err);
    return { error: "Failed to delete event." };
  }
}

export async function archiveEvent(id: string) {
  const user = await getAuthenticatedAdmin();
  const denied = deny(user.level, "events:write");
  if (denied) return { error: denied.error };

  const event = await prisma.event.findFirst({
    where: { id, organizerId: user.ownerId },
  });

  if (!event) {
    return { error: "Event not found" };
  }

  try {
    await prisma.event.update({
      where: { id },
      data: { status: EventStatus.ARCHIVED },
    });
    revalidatePath("/admin/events");
    revalidatePath(`/events/${event.slug}`);
    revalidatePath("/");
    updateTag("events");
    invalidateSearchCache();
    notifySearchEngines([`/events/${event.slug}`, "/events"]);
    return { success: true };
  } catch (err) {
    console.error("Failed to archive event:", err);
    return { error: "Failed to archive event." };
  }
}

// Fetch events list for data table
export async function getAdminEvents(options?: {
  search?: string;
  category?: string;
  status?: string;
  sortBy?: string;
  page?: number;
  perPage?: number;
}) {
  const user = await getAuthenticatedAdmin();

  const { search, category, status, sortBy = "date" } = options ?? {};
  const page = Math.max(1, Math.trunc(Number(options?.page ?? 1)) || 1);
  const perPage = Math.min(100, Math.max(1, Math.trunc(Number(options?.perPage ?? 10)) || 10));
  const skip = (page - 1) * perPage;

  const where: Prisma.EventWhereInput = {
    organizerId: user.ownerId,
  };

  if (category) {
    where.categoryId = category;
  }

  if (status) {
    where.status = status as EventStatus;
  }

  const orderBy = (() => {
    switch (sortBy) {
      case "newest": return { createdAt: "desc" as const };
      case "oldest": return { createdAt: "asc" as const };
      case "alphabetical": return { title: "asc" as const };
      case "date":
      default: return { date: "asc" as const };
    }
  })();

  const include = {
    category: true,
    images: { where: { isHero: true }, take: 1 },
    _count: { select: { registrations: { where: { status: { not: "CANCELLED" } } } } },
  } satisfies Prisma.EventInclude;

  if (search?.trim()) {
    // Typo-tolerant search: rank this organizer's events (a few hundred at most) in memory, best match first, then page the result
    const all = await prisma.event.findMany({ where, include, orderBy, take: 1000 });
    const ranked = fuzzyRank(all, search, (e) => [{ text: e.title, weight: 2 }, e.location, e.category.name, { text: e.description, weight: 0.5 }]);
    return { events: ranked.slice(skip, skip + perPage), total: ranked.length, hasMore: skip + perPage < ranked.length, canWrite: can(user.level, "events:write"), canDelete: user.role === UserRole.SUPER_ADMIN };
  }

  const [events, total] = await Promise.all([
    prisma.event.findMany({ where, include, orderBy, take: perPage, skip }),
    prisma.event.count({ where }),
  ]);

  return { events, total, hasMore: skip + perPage < total, canWrite: can(user.level, "events:write"), canDelete: user.role === UserRole.SUPER_ADMIN };
}

// ─── Category CRUD ───────────────────────────────────────────────────────────

export async function createCategory(name: string, icon: string, description: string, color: string) {
  const user = await getAuthenticatedAdmin();
  const denied = deny(user.level, "categories");
  if (denied) return { error: denied.error };

  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  try {
    const category = await prisma.category.create({
      data: { name, slug, icon, description, color },
    });
    revalidatePath("/admin/categories");
    return { success: true, category };
  } catch (err) {
    return { error: "Category name or slug already exists." };
  }
}

export async function updateCategory(id: string, name: string, icon: string, description: string, color: string) {
  const user = await getAuthenticatedAdmin();
  const denied = deny(user.level, "categories");
  if (denied) return { error: denied.error };

  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  try {
    await prisma.category.update({
      where: { id },
      data: { name, slug, icon, description, color },
    });
    revalidatePath("/admin/categories");
    return { success: true };
  } catch (err) {
    return { error: "Failed to update category." };
  }
}

export async function getAdminCategories() {
  await getAuthenticatedAdmin();
  return prisma.category.findMany({
    orderBy: { name: "asc" },
  });
}

export async function archiveCategory(id: string, isArchived: boolean) {
  const user = await getAuthenticatedAdmin();
  const denied = deny(user.level, "categories");
  if (denied) return { error: denied.error };

  // If archiving, ensure no active published events are using this category
  if (isArchived) {
    const count = await prisma.event.count({
      where: { categoryId: id, status: EventStatus.PUBLISHED },
    });
    if (count > 0) {
      return { error: "Cannot archive category. It is currently being used by published events." };
    }
  }

  try {
    await prisma.category.update({
      where: { id },
      data: { isArchived },
    });
    revalidatePath("/admin/categories");
    return { success: true };
  } catch (err) {
    return { error: "Failed to modify category archive status." };
  }
}

// ─── Organizer Profile & Settings ──────────────────────────────────────────

const organizerProfileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  college: z.string().min(2, "College name is required"),
  department: z.string().min(2, "Department is required"),
  position: z.string().min(2, "Position is required"),
  // Omitted by the College page; undefined leaves the stored phone untouched
  phone: z.string().regex(/^\+?[0-9\s-]{10,15}$/, "Enter a valid phone number").optional(),
  description: z.string().optional().nullable(),
  website: z.string().optional().nullable(),
  instagram: z.string().optional().nullable(),
  linkedin: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  // Public college page. undefined leaves the stored value alone; "" / null / [] resets to the page default.
  pageTagline: z.string().trim().max(160, "Tagline must be 160 characters or less").optional().nullable(),
  pageCredentials: z
    .array(
      z.object({
        label: z.string().trim().min(1, "Each badge needs a title").max(40, "Badge titles must be 40 characters or less"),
        detail: z.string().trim().max(50, "Badge details must be 50 characters or less"),
      }),
    )
    .max(6, "Up to 6 badges")
    .optional()
    .nullable(),
  pageLogo: z.string().trim().refine(isImageUrl, "Logo must be a direct https link to an image").or(z.literal("")).optional().nullable(),
  pageHero: z.string().trim().refine(isImageUrl, "Hero photo must be a direct https link to an image").or(z.literal("")).optional().nullable(),
  pageAccent: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Colour must look like #F25E36").or(z.literal("")).optional().nullable(),
});

export type OrganizerProfileData = z.infer<typeof organizerProfileSchema>;

export async function updateOrganizerProfile(data: OrganizerProfileData) {
  const user = await getAuthenticatedAdmin();
  const denied = deny(user.level, "college");
  if (denied) return { error: denied.error };

  const parsed = organizerProfileSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { name, college, department, position, phone, description, website, instagram, linkedin, address } = parsed.data;

  // Public-page fields: only touched when the caller sent them
  const page: {
    pageTagline?: string | null;
    pageLogo?: string | null;
    pageHero?: string | null;
    pageAccent?: string | null;
    pageCredentials?: Prisma.InputJsonValue | typeof Prisma.JsonNull;
  } = {};
  const d = parsed.data;
  if (d.pageTagline !== undefined) page.pageTagline = d.pageTagline || null;
  if (d.pageLogo !== undefined) page.pageLogo = d.pageLogo || null;
  if (d.pageHero !== undefined) page.pageHero = d.pageHero || null;
  if (d.pageAccent !== undefined) page.pageAccent = d.pageAccent || null;
  if (d.pageCredentials !== undefined) page.pageCredentials = d.pageCredentials === null ? Prisma.JsonNull : d.pageCredentials;

  try {
    const before = await prisma.organizerProfile.findUnique({ where: { userId: user.ownerId }, select: { college: true } });

    // A team admin edits the owner's college profile, never the owner's personal account name
    if (!user.isTeam) {
      await prisma.user.update({
        where: { id: user.id },
        data: { name },
      });
    }

    await prisma.organizerProfile.upsert({
      where: { userId: user.ownerId },
      update: { college, department, position, phone, description, website, instagram, linkedin, address, ...page },
      create: { userId: user.ownerId, college, department, position, phone, description, website, instagram, linkedin, address, ...page },
    });

    // Renaming the college must carry the public page with it: register the new name, drop the old record once unused
    const clean = (v: string) => v.trim().replace(/\s+/g, " ");
    const oldName = before ? clean(before.college) : "";
    const newName = clean(college);
    if (oldName && newName && oldName.toLowerCase() !== newName.toLowerCase()) {
      const exists = await prisma.college.findFirst({ where: { name: { equals: newName, mode: "insensitive" } }, select: { id: true } });
      if (!exists) await prisma.college.create({ data: { name: newName } });
      const stillUsed = await prisma.organizerProfile.count({ where: { college: { equals: oldName, mode: "insensitive" } } });
      if (!stillUsed) await prisma.college.deleteMany({ where: { name: { equals: oldName, mode: "insensitive" } } });
    }

    revalidatePath("/admin/profile");
    revalidatePath("/admin/college");
    revalidatePath("/colleges", "layout");
    invalidateSearchCache();
    return { success: true };
  } catch (err) {
    return { error: "Failed to update organizer profile." };
  }
}

export async function getOrganizerProfile() {
  const user = await getAuthenticatedAdmin();
  const profile = user.ownerProfile; // the owner's profile, already loaded by the cached auth lookup
  return {
    name: (user.isTeam ? user.ownerName : user.name) || "",
    college: profile?.college || "",
    department: profile?.department || "",
    position: profile?.position || "",
    description: profile?.description || "",
    website: profile?.website || "",
    instagram: profile?.instagram || "",
    linkedin: profile?.linkedin || "",
    address: profile?.address || "",
    pageTagline: profile?.pageTagline || "",
    pageCredentials: Array.isArray(profile?.pageCredentials) ? (profile.pageCredentials as { label: string; detail: string }[]) : null,
    pageLogo: profile?.pageLogo || "",
    pageHero: profile?.pageHero || "",
    pageAccent: profile?.pageAccent || "",
    phone: profile?.phone || "",
    email: user.isTeam ? user.ownerEmail : user.email,
    emailAlerts: profile?.emailAlerts ?? true,
    weeklyDigest: profile?.weeklyDigest ?? false,
    deletionRequestedAt: profile?.deletionRequestedAt?.toISOString() ?? null,
    verificationStatus: profile?.verificationStatus || "PENDING",
  };
}

// ─── Admin Settings (notifications, password, team, deletion) ──────────────

export async function updateNotificationPrefs(prefs: { emailAlerts: boolean; weeklyDigest: boolean }) {
  const user = await getAuthenticatedAdmin();
  const denied = deny(user.level, "owner");
  if (denied) return { error: denied.error };
  const result = await prisma.organizerProfile.updateMany({
    where: { userId: user.id },
    data: { emailAlerts: !!prefs.emailAlerts, weeklyDigest: !!prefs.weeklyDigest },
  });
  if (result.count === 0) return { error: "Complete your organizer profile first." };
  return { success: true };
}

export async function changeAdminPassword(currentPassword: string, newPassword: string) {
  await getAuthenticatedAdmin();
  if (!newPassword || newPassword.length < 8) return { error: "New password must be at least 8 characters." };
  try {
    // Better Auth verifies the current password and stores the new hash in Account
    await auth.api.changePassword({
      body: { currentPassword, newPassword, revokeOtherSessions: true },
      headers: await headers(),
    });
    return { success: true };
  } catch (err) {
    return { error: (err as { body?: { message?: string } })?.body?.message || (err as Error)?.message || "Failed to change password." };
  }
}

export async function getTeamMembers() {
  const user = await getAuthenticatedAdmin();
  const canManage = can(user.level, "team");
  // Only people who may manage the team get the list of who is on it
  const members = canManage
    ? await prisma.organizerTeamMember.findMany({ where: { organizerId: user.ownerId }, orderBy: { createdAt: "asc" } })
    : [];
  return {
    owner: { name: user.ownerName, email: user.ownerEmail },
    college: user.ownerProfile?.college ?? "",
    level: user.level,
    canManage,
    members: members.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() })),
  };
}

const teamInviteSchema = z.object({
  email: z.string().email("Enter a valid email address").max(254),
  role: z.enum(INVITE_ROLES),
});

/** Emails the accept link. Returns an error string (and leaves nothing half-created) if the email can't be sent. */
async function sendInvite(memberId: string, user: Awaited<ReturnType<typeof getAuthenticatedAdmin>>, email: string, role: string) {
  const token = await createInviteToken(memberId);
  const url = `${appUrl}/team-invite?id=${encodeURIComponent(memberId)}&token=${encodeURIComponent(token)}`;
  const roleKey = (INVITE_ROLES as readonly string[]).includes(role) ? (role as (typeof INVITE_ROLES)[number]) : "VIEWER";
  const sent = await sendTeamInviteEmail({
    to: email,
    inviterName: user.name || "Your team",
    college: user.ownerProfile?.college || "your college",
    roleLabel: ROLE_LABEL[roleKey],
    roleSummary: ROLE_SUMMARY[roleKey],
    url,
  });
  if (!sent.success) {
    await deleteInviteToken(memberId);
    return "We couldn't send the invitation email right now. Please try again in a moment.";
  }
  return null;
}

export async function addTeamMember(email: string, role: string) {
  const user = await getAuthenticatedAdmin();
  const denied = deny(user.level, "team");
  if (denied) return { error: denied.error };

  const parsed = teamInviteSchema.safeParse({ email: email.trim().toLowerCase(), role });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const target = parsed.data.email;
  if (target === user.ownerEmail.toLowerCase() || target === user.email.toLowerCase()) return { error: "That's already you or the owner." };

  try {
    // People who run their own organizer account (or are super admins) already have a console of their own
    const existing = await prisma.user.findFirst({ where: { email: { equals: target, mode: "insensitive" } }, select: { role: true } });
    if (existing && (existing.role === "ORGANIZER" || existing.role === "SUPER_ADMIN")) {
      return { error: "This person already has their own organizer account, so they can't join a team." };
    }

    const member = await prisma.organizerTeamMember.create({
      data: { organizerId: user.ownerId, email: target, role: parsed.data.role },
    });
    const failure = await sendInvite(member.id, user, target, parsed.data.role);
    if (failure) {
      await prisma.organizerTeamMember.delete({ where: { id: member.id } });
      return { error: failure };
    }
    revalidatePath("/admin/settings");
    return { success: true };
  } catch (err) {
    if ((err as { code?: string })?.code === "P2002") return { error: "This email is already on your team. Use Resend if they haven't accepted yet." };
    console.error("addTeamMember failed:", err);
    return { error: "Failed to send the invitation." };
  }
}

/** Sends a fresh link to someone who hasn't accepted yet; the old link stops working. */
export async function resendTeamInvite(id: string) {
  const user = await getAuthenticatedAdmin();
  const denied = deny(user.level, "team");
  if (denied) return { error: denied.error };

  const member = await prisma.organizerTeamMember.findFirst({ where: { id, organizerId: user.ownerId, status: "PENDING" } });
  if (!member) return { error: "This invitation is no longer pending." };
  const wait = await resendWaitSeconds(member.id);
  if (wait > 0) return { error: `Please wait ${wait}s before sending it again.` };
  const failure = await sendInvite(member.id, user, member.email, member.role);
  if (failure) return { error: failure };
  return { success: true };
}

export async function removeTeamMember(id: string) {
  const user = await getAuthenticatedAdmin();
  const denied = deny(user.level, "team");
  if (denied) return { error: denied.error };

  // Scoped to this owner's team, so nobody can remove another team's members by guessing an id
  const { count } = await prisma.organizerTeamMember.deleteMany({ where: { id, organizerId: user.ownerId } });
  if (count > 0) await deleteInviteToken(id); // a pending link dies with the invitation; an accepted member loses access on their next request
  revalidatePath("/admin/settings");
  return { success: true };
}

export interface CollegeAccessRequestItem {
  userId: string;
  name: string;
  email: string;
  phone: string | null;
  department: string;
  position: string;
  status: string;
  createdAt: string;
}

/** List join requests for the current college admin's own college (never exposed to Super Admin). */
export async function getCollegeAccessRequests(): Promise<{ requests: CollegeAccessRequestItem[] }> {
  const user = await getAuthenticatedAdmin();
  if (!can(user.level, "team")) return { requests: [] };
  const myCollege = user.ownerProfile?.college?.trim();
  if (!myCollege) return { requests: [] };

  const rows = await prisma.organizerProfile.findMany({
    where: {
      approvalTarget: "COLLEGE_ADMIN",
      college: { equals: myCollege, mode: "insensitive" },
      verificationStatus: { in: ["PENDING", "APPROVED", "REJECTED"] },
    },
    orderBy: { createdAt: "desc" },
    include: { user: { select: { id: true, name: true, email: true } } },
  });

  const sorted = [...rows].sort((a, b) => {
    if (a.verificationStatus === "PENDING" && b.verificationStatus !== "PENDING") return -1;
    if (a.verificationStatus !== "PENDING" && b.verificationStatus === "PENDING") return 1;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  return {
    requests: sorted.map((r) => ({
      userId: r.user.id,
      name: r.user.name,
      email: r.user.email,
      phone: r.phone,
      department: r.department,
      position: r.position,
      status: r.verificationStatus,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

/** Approve or reject a community member's request to join this college's admin dashboard. */
export async function reviewCollegeAccessRequest(
  targetUserId: string,
  decision: "APPROVED" | "REJECTED",
  role: string = "EDITOR",
) {
  const user = await getAuthenticatedAdmin();
  const denied = deny(user.level, "team");
  if (denied) return { error: denied.error };

  const myCollege = user.ownerProfile?.college?.trim();
  if (!myCollege || user.ownerProfile?.verificationStatus !== "APPROVED") {
    return { error: "Only an approved college admin can review join requests." };
  }
  if (decision !== "APPROVED" && decision !== "REJECTED") {
    return { error: "Invalid decision." };
  }

  const chosenRole: (typeof INVITE_ROLES)[number] = (INVITE_ROLES as readonly string[]).includes(role)
    ? (role as (typeof INVITE_ROLES)[number])
    : "EDITOR";

  try {
    const target = await prisma.organizerProfile.findUnique({
      where: { userId: targetUserId },
      include: { user: { select: { id: true, email: true } } },
    });
    if (
      !target ||
      target.approvalTarget !== "COLLEGE_ADMIN" ||
      target.college.trim().toLowerCase() !== myCollege.toLowerCase()
    ) {
      return { error: "Access request not found for your college." };
    }

    const emailLower = target.user.email.trim().toLowerCase();

    if (decision === "APPROVED") {
      await prisma.$transaction([
        prisma.organizerProfile.update({
          where: { userId: targetUserId },
          data: { verificationStatus: "APPROVED", approvedBy: user.id, approvedAt: new Date() },
        }),
        prisma.organizerTeamMember.upsert({
          where: { organizerId_email: { organizerId: user.ownerId, email: emailLower } },
          create: { organizerId: user.ownerId, email: emailLower, role: chosenRole, status: "ACTIVE" },
          update: { role: chosenRole, status: "ACTIVE" },
        }),
        prisma.notification.create({
          data: {
            userId: targetUserId,
            message: `Your request to join ${target.college} has been approved by the college admin.`,
          },
        }),
      ]);
    } else {
      await prisma.$transaction([
        prisma.organizerProfile.update({
          where: { userId: targetUserId },
          data: { verificationStatus: "REJECTED", approvedBy: null, approvedAt: null },
        }),
        prisma.organizerTeamMember.deleteMany({
          where: { organizerId: user.ownerId, email: { equals: emailLower, mode: "insensitive" } },
        }),
        prisma.notification.create({
          data: {
            userId: targetUserId,
            message: `Your request to join ${target.college} was not approved by the college admin.`,
          },
        }),
      ]);
    }

    revalidatePath("/admin/settings");
    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    console.error("reviewCollegeAccessRequest failed:", err);
    return { error: "Could not update the access request. Please try again." };
  }
}

export async function requestAccountDeletion() {
  const user = await getAuthenticatedAdmin();
  const denied = deny(user.level, "owner");
  if (denied) return { error: denied.error };
  const result = await prisma.organizerProfile.updateMany({
    where: { userId: user.id },
    data: { deletionRequestedAt: new Date() },
  });
  if (result.count === 0) return { error: "No organizer profile found." };
  return { success: true };
}

// ─── Extra Multi-Tenant SaaS Actions ────────────────────────────────────────

export async function getAdminParticipants() {
  const user = await getAuthenticatedAdmin();
  const registrations = await prisma.registration.findMany({
    where: { event: { organizerId: user.ownerId } },
    include: {
      student: { include: { user: true } },
      event: true,
      ticket: true
    },
    orderBy: { registeredAt: "desc" }
  });

  return registrations.map(reg => ({
    id: reg.id,
    participantName: reg.student.user.name || "Student",
    email: reg.student.user.email || "",
    phone: reg.student.phoneNumber || "",
    college: reg.student.college,
    eventName: reg.event.title,
    ticketNumber: reg.ticket?.ticketNumber || "N/A",
    checkedIn: reg.checkedIn,
    registeredAt: reg.registeredAt
  }));
}

export async function getAdminPayments() {
  await getAuthenticatedAdmin();
  // Multi-tenant Payments (returns 0 for now as all events are free)
  return {
    revenue: 0,
    settled: 0,
    pending: 0,
    refunds: 0,
    transactions: []
  };
}

export async function getAdminAnalytics() {
  const user = await getAuthenticatedAdmin();

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 6);
  weekStart.setHours(0, 0, 0, 0);

  // 2 parallel queries instead of 9 sequential round trips (7 per-day counts + top events + categories)
  const [recent, events] = await Promise.all([
    prisma.registration.findMany({
      where: { event: { organizerId: user.ownerId }, registeredAt: { gte: weekStart } },
      select: { registeredAt: true },
    }),
    prisma.event.findMany({
      where: { organizerId: user.ownerId },
      select: {
        title: true,
        category: { select: { name: true } },
        _count: { select: { registrations: { where: { status: { not: "CANCELLED" } } } } },
      },
    }),
  ]);

  // Past 7 days registration trends (bucketed by local day, same as before)
  const dailyRegistrations = Array.from({ length: 7 }, (_, i) => {
    const start = new Date(weekStart);
    start.setDate(start.getDate() + i);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return {
      label: start.toLocaleDateString("en-US", { weekday: "short" }),
      value: recent.filter((r) => r.registeredAt >= start && r.registeredAt < end).length,
    };
  });

  // Top events by signups count
  const topEvents = [...events]
    .sort((a, b) => b._count.registrations - a._count.registrations)
    .slice(0, 5)
    .map((e) => ({ name: e.title, value: e._count.registrations }));

  // Category distribution
  const byCategory = new Map<string, number>();
  for (const e of events) {
    byCategory.set(e.category.name, (byCategory.get(e.category.name) ?? 0) + e._count.registrations);
  }
  const categoryDistribution = [...byCategory]
    .map(([category, value]) => ({ category, value }))
    .filter((c) => c.value > 0);

  return {
    dailyRegistrations,
    topEvents,
    categoryDistribution
  };
}

export async function getAdminNotifications() {
  const user = await getAuthenticatedAdmin();
  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 20
  });

  return notifications.map(n => ({
    id: n.id,
    message: n.message,
    read: n.read,
    createdAt: n.createdAt
  }));
}

export async function toggleParticipantAttendance(registrationId: string) {
  const user = await getAuthenticatedAdmin();
  const denied = deny(user.level, "attendance");
  if (denied) return { error: denied.error };
  const reg = await prisma.registration.findFirst({
    where: { id: registrationId, event: { organizerId: user.ownerId } }
  });
  if (!reg) {
    return { error: "Registration not found or unauthorized" };
  }
  if (reg.status === "CANCELLED") {
    return { error: "Cannot change attendance for a cancelled registration" };
  }
  // Keep every check-in flag (registration + ticket) in sync with the toggle
  const checkingIn = !reg.checkedIn;
  const updated = await prisma.$transaction(async (tx) => {
    const r = await tx.registration.update({
      where: { id: registrationId },
      data: {
        checkedIn: checkingIn,
        checkedInAt: checkingIn ? new Date() : null,
        checkedInBy: checkingIn ? user.id : null,
        checkInMethod: "MANUAL",
        checkInStatus: checkingIn ? "CHECKED_IN" : "NOT_CHECKED_IN",
        status: checkingIn ? "CHECKED_IN" : "CONFIRMED",
      },
    });
    await tx.ticket.updateMany({
      where: { registrationId, status: { in: ["ACTIVE", "USED"] } },
      data: { status: checkingIn ? "USED" : "ACTIVE" },
    });
    return r;
  });
  revalidatePath("/admin/participants");
  revalidatePath("/admin");
  return { success: true, checkedIn: updated.checkedIn };
}

/** Re-sends the participant's pass: the same email (event details, entry QR, PDF ticket) they got when registering. */
export async function resendTicketEmail(registrationId: string) {
  const user = await getAuthenticatedAdmin();
  const denied = deny(user.level, "attendance");
  if (denied) return { error: denied.error };
  const reg = await prisma.registration.findFirst({
    where: { id: registrationId, event: { organizerId: user.ownerId } },
    include: {
      ticket: true,
      student: { include: { user: { select: { name: true, email: true } } } },
      event: { include: { category: { select: { name: true } }, organizer: { select: { name: true, organizerProfile: { select: { college: true } } } } } },
    },
  });
  if (!reg) return { error: "Registration not found or unauthorized" };
  if (reg.status === "CANCELLED") return { error: "This registration was cancelled, so there is no pass to send." };
  if (!reg.ticket || reg.ticket.status === "CANCELLED") return { error: "This registration has no active pass to send." };
  if (!reg.student.user.email) return { error: "This participant has no email address." };

  const sent = await sendTicketConfirmationEmail({
    to: reg.student.user.email,
    studentName: reg.student.user.name || "there",
    eventTitle: reg.event.title,
    eventDate: reg.event.date,
    venue: reg.event.location,
    college: reg.event.organizer.organizerProfile?.college,
    organizerName: reg.event.organizer.name,
    category: reg.event.category.name,
    teamName: reg.teamName,
    ticketId: reg.ticket.id,
    ticketNumber: reg.ticket.ticketNumber,
    verificationToken: reg.ticket.verificationToken,
  });
  if (!sent.success) {
    return { error: sent.error === "Email is not configured" ? "Email isn't set up on this server (BREVO_API_KEY / EMAIL_FROM)." : "The email service rejected the message. Try again in a minute." };
  }
  return { success: true, to: reg.student.user.email };
}

export async function markNotificationRead(notificationId: string) {
  const user = await getAuthenticatedAdmin();
  await prisma.notification.updateMany({
    where: { id: notificationId, userId: user.id },
    data: { read: true },
  });
  revalidatePath("/admin/notifications");
  return { success: true };
}

export async function markAllNotificationsRead() {
  const user = await getAuthenticatedAdmin();
  await prisma.notification.updateMany({
    where: { userId: user.id, read: false },
    data: { read: true },
  });
  revalidatePath("/admin/notifications");
  return { success: true };
}

export async function deleteNotification(notificationId: string) {
  const user = await getAuthenticatedAdmin();
  await prisma.notification.deleteMany({
    where: { id: notificationId, userId: user.id },
  });
  revalidatePath("/admin/notifications");
  return { success: true };
}

export async function getEligibleCertificateEvents() {
  const user = await getAuthenticatedAdmin();
  const events = await prisma.event.findMany({
    where: {
      organizerId: user.ownerId,
      registrations: { some: { checkedIn: true } },
    },
    include: {
      _count: { select: { registrations: { where: { status: { not: "CANCELLED" } } } } },
      registrations: {
        where: { checkedIn: true },
        select: { id: true },
      },
    },
    orderBy: { date: "desc" },
  });

  return events.map((e) => ({
    id: e.id,
    title: e.title,
    date: e.date,
    totalRegistrations: e._count.registrations,
    checkedInCount: e.registrations.length,
  }));
}

export async function issueBulkCertificatesAction(eventId: string) {
  const user = await getAuthenticatedAdmin();
  const denied = deny(user.level, "certificates");
  if (denied) return { error: denied.error };

  const event = await prisma.event.findFirst({
    where: { id: eventId, organizerId: user.ownerId },
  });

  if (!event) {
    return { error: "Event not found or unauthorized" };
  }

  // Idempotent: skip cancelled and already-issued registrations
  const pending = { eventId, checkedIn: true, status: { notIn: ["CANCELLED", "CERTIFICATE_ISSUED"] as ("CANCELLED" | "CERTIFICATE_ISSUED")[] } };
  const checkedInRegs = await prisma.registration.findMany({
    where: pending,
    include: { student: { include: { user: true } } },
  });

  if (checkedInRegs.length === 0) {
    return { error: "No new checked-in attendees to issue certificates to." };
  }

  await prisma.registration.updateMany({
    where: { id: { in: checkedInRegs.map((r) => r.id) } },
    data: { status: "CERTIFICATE_ISSUED" },
  });

  // One batched insert instead of a serial query per attendee
  await prisma.notification.createMany({
    data: checkedInRegs.map((reg) => ({
      userId: reg.student.userId,
      message: `Your Certificate of Participation for "${event.title}" has been issued!`,
    })),
  });

  for (const reg of checkedInRegs) {
    sendCertificateIssuedEmail({
      to: reg.student.user.email,
      studentName: reg.student.user.name,
      eventTitle: event.title,
    }).catch((err) => console.error("Certificate email error:", err));
  }

  revalidatePath("/admin/certificates");
  revalidatePath("/dashboard/events");

  return { success: true, count: checkedInRegs.length };
}

export async function getAdminAttendanceAction(options?: { eventId?: string; search?: string; status?: "ALL" | "CHECKED_IN" | "PENDING" }) {
  const user = await getAuthenticatedAdmin();
  const { eventId, search, status = "ALL" } = options ?? {};

  const where: Prisma.RegistrationWhereInput = {
    event: {
      organizerId: user.role === "SUPER_ADMIN" ? undefined : user.ownerId,
      ...(eventId ? { id: eventId } : {}),
    },
  };

  if (status === "CHECKED_IN") {
    where.checkedIn = true;
  } else if (status === "PENDING") {
    where.checkedIn = false;
  }

  const [allRegistrations, events] = await Promise.all([
    prisma.registration.findMany({
      where,
      include: {
        event: { select: { id: true, title: true, date: true, location: true } },
        student: {
          include: {
            user: { select: { name: true, email: true, image: true } },
          },
        },
        ticket: { select: { ticketNumber: true, status: true, verificationToken: true } },
      },
      orderBy: { registeredAt: "desc" },
    }),
    prisma.event.findMany({
      where: user.role === "SUPER_ADMIN" ? {} : { organizerId: user.ownerId },
      select: { id: true, title: true },
      orderBy: { title: "asc" },
    }),
  ]);

  // Typo-tolerant search (lower case, misspellings, partial words) ranked best-first
  const registrations = fuzzyRank(allRegistrations, search ?? "", (r) => [
    { text: r.student.user.name, weight: 2 }, r.student.user.email, r.student.college, { text: r.event.title, weight: 1.5 }, r.ticket?.ticketNumber,
  ]);

  const totalCount = registrations.length;
  const checkedInCount = registrations.filter((r) => r.checkedIn).length;
  const pendingCount = totalCount - checkedInCount;

  return {
    registrations: registrations.map((r) => ({
      id: r.id,
      participantName: r.student.user.name || "Student",
      email: r.student.user.email,
      college: r.student.college,
      branch: r.student.branch,
      academicYear: r.student.academicYear,
      phone: r.student.phoneNumber || "Not provided",
      eventName: r.event.title,
      eventId: r.event.id,
      checkedIn: r.checkedIn,
      checkedInAt: r.checkedInAt,
      checkInMethod: r.checkInMethod || "N/A",
      checkInDevice: r.checkInDevice || "N/A",
      ticketNumber: r.ticket?.ticketNumber || "N/A",
      registrationStatus: r.status,
      teamName: r.teamName,
    })),
    stats: {
      totalCount,
      checkedInCount,
      pendingCount,
      percentage: totalCount > 0 ? Math.round((checkedInCount / totalCount) * 100) : 0,
    },
    events,
  };
}

export async function getAdminTicketsAction(options?: { eventId?: string; search?: string; status?: string }) {
  const user = await getAuthenticatedAdmin();
  const { eventId, search, status } = options ?? {};

  const where: Prisma.TicketWhereInput = {
    event: {
      organizerId: user.role === "SUPER_ADMIN" ? undefined : user.ownerId,
      ...(eventId ? { id: eventId } : {}),
    },
  };

  if (status && status !== "ALL") {
    where.status = status;
  }

  const [allTickets, events] = await Promise.all([
    prisma.ticket.findMany({
      where,
      include: {
        event: { select: { id: true, title: true, date: true, location: true } },
        student: {
          include: {
            user: { select: { name: true, email: true } },
          },
        },
        registration: { select: { teamName: true, status: true, checkedIn: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.event.findMany({
      where: user.role === "SUPER_ADMIN" ? {} : { organizerId: user.ownerId },
      select: { id: true, title: true },
      orderBy: { title: "asc" },
    }),
  ]);

  const tickets = fuzzyRank(allTickets, search ?? "", (t) => [
    t.ticketNumber, t.verificationToken, { text: t.student.user.name, weight: 2 }, t.student.user.email, t.student.college, { text: t.event.title, weight: 1.5 },
  ]);

  return {
    tickets: tickets.map((t) => ({
      id: t.id,
      ticketNumber: t.ticketNumber,
      verificationToken: t.verificationToken,
      status: t.status,
      issuedAt: t.issuedAt,
      downloadCount: t.downloadCount,
      qrCode: t.qrCode,
      studentName: t.student.user.name,
      studentEmail: t.student.user.email,
      studentCollege: t.student.college,
      eventName: t.event.title,
      eventDate: t.event.date,
      teamName: t.registration?.teamName || "Individual",
      checkedIn: t.registration?.checkedIn || false,
    })),
    events,
  };
}

/**
 * Toggle whether registration is open or closed/frozen for an event.
 */
export async function toggleEventRegistrationStatusAction(eventId: string, isClosed: boolean) {
  const user = await getAuthenticatedAdmin();
  const denied = deny(user.level, "events:write");
  if (denied) return { error: denied.error };

  const event = await prisma.event.findFirst({
    where: {
      id: eventId,
      ...(user.role === "SUPER_ADMIN" ? {} : { organizerId: user.ownerId }),
    },
  });

  if (!event) {
    return { error: "Event not found or unauthorized." };
  }

  try {
    const updated = await prisma.event.update({
      where: { id: eventId },
      data: { isClosed },
    });

    revalidatePath("/admin/registrations");
    revalidatePath("/admin/events");
    revalidatePath(`/admin/events/${eventId}`);
    revalidatePath(`/events/${event.slug}`);
    revalidatePath("/");
    invalidateSearchCache();

    return { success: true, isClosed: updated.isClosed };
  } catch (err) {
    console.error("Failed to toggle event registration status:", err);
    return { error: "Failed to update registration status." };
  }
}

/**
 * Fetch detailed attendee registrations list with full filters and stats.
 */
export async function getAdminRegistrationsAction(options?: {
  eventId?: string;
  search?: string;
  status?: string;
}) {
  const user = await getAuthenticatedAdmin();
  const { eventId, search, status } = options ?? {};

  const where: Prisma.RegistrationWhereInput = {
    event: {
      organizerId: user.role === "SUPER_ADMIN" ? undefined : user.ownerId,
      ...(eventId ? { id: eventId } : {}),
    },
  };

  if (status && status !== "ALL") {
    if (status === "CHECKED_IN") {
      where.checkedIn = true;
    } else {
      where.status = status as RegistrationStatus;
    }
  }

  const [allRegistrations, events] = await Promise.all([
    prisma.registration.findMany({
      where,
      include: {
        event: {
          select: {
            id: true,
            title: true,
            slug: true,
            date: true,
            location: true,
            capacity: true,
            isClosed: true,
          },
        },
        student: {
          include: {
            user: { select: { name: true, email: true, image: true } },
          },
        },
        ticket: true,
        teamMembers: true,
      },
      orderBy: { registeredAt: "desc" },
    }),
    prisma.event.findMany({
      where: user.role === "SUPER_ADMIN" ? {} : { organizerId: user.ownerId },
      select: {
        id: true,
        title: true,
        slug: true,
        capacity: true,
        isClosed: true,
        _count: { select: { registrations: { where: { status: { not: "CANCELLED" } } } } },
      },
      orderBy: { title: "asc" },
    }),
  ]);

  const registrations = fuzzyRank(allRegistrations, search ?? "", (r) => [
    { text: r.student.user.name, weight: 2 }, r.student.user.email, r.student.college, r.student.studentId, { text: r.event.title, weight: 1.5 }, r.ticket?.ticketNumber,
  ]);

  const totalCount = registrations.length;
  const confirmedCount = registrations.filter((r) => r.status === "CONFIRMED" || r.status === "CHECKED_IN").length;
  const checkedInCount = registrations.filter((r) => r.checkedIn).length;
  const cancelledCount = registrations.filter((r) => r.status === "CANCELLED").length;

  return {
    registrations: registrations.map((r) => ({
      id: r.id,
      participantName: r.student.user.name || "Student",
      email: r.student.user.email,
      college: r.student.college,
      branch: r.student.branch,
      academicYear: r.student.academicYear,
      rollNumber: r.student.studentId || "N/A",
      phone: r.student.phoneNumber || "N/A",
      eventName: r.event.title,
      eventSlug: r.event.slug,
      eventId: r.event.id,
      eventDate: r.event.date,
      eventCapacity: r.event.capacity,
      eventIsClosed: r.event.isClosed,
      status: r.status,
      checkedIn: r.checkedIn,
      checkedInAt: r.checkedInAt,
      ticketNumber: r.ticket?.ticketNumber || "N/A",
      ticketStatus: r.ticket?.status || "N/A",
      ticketId: r.ticket?.id || null,
      teamName: r.teamName || null,
      registrationType: r.registrationType || "INDIVIDUAL",
      registeredAt: r.registeredAt,
      answers: r.registrationAnswers as Record<string, string> | null,
    })),
    stats: {
      totalCount,
      confirmedCount,
      checkedInCount,
      cancelledCount,
    },
    events: events.map((e) => ({
      id: e.id,
      title: e.title,
      slug: e.slug,
      capacity: e.capacity,
      isClosed: e.isClosed,
      registeredCount: e._count.registrations,
    })),
  };
}




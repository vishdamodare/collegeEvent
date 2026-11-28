"use server";

import { fuzzyRank } from "@/lib/fuzzy";
import { prisma } from "@/lib/prisma";
import { getAdminUser } from "@/lib/admin-auth";
import { notifySearchEngines } from "@/lib/indexnow";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { EventStatus, UserRole, RegistrationStatus, Prisma } from "@prisma/client";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { isImageUrl } from "@/utils/imageUrl";
import { sendCertificateIssuedEmail } from "@/lib/email";

// Helper to get authenticated user & verify role
async function getAuthenticatedAdmin() {
  // Cached per request (shared with admin/layout.tsx); role read from the DB, not the session cookie cache
  const { session, user: db } = await getAdminUser();
  const user = session?.user;
  if (!user) throw new Error("Unauthorized access");
  if (!db || (db.role !== UserRole.ORGANIZER && db.role !== UserRole.SUPER_ADMIN)) {
    throw new Error("Unauthorized access");
  }
  // Mirror admin/layout.tsx: blocked/rejected organizers can't call actions directly either
  if (db.role === UserRole.ORGANIZER && db.organizerProfile?.verificationStatus !== "APPROVED") {
    throw new Error("Unauthorized access");
  }
  return { ...user, role: db.role };
}

// ─── Dashboard Stats ──────────────────────────────────────────────────────────

export async function getAdminDashboardStats() {
  const user = await getAuthenticatedAdmin();
  const now = new Date();
  const mine = { event: { organizerId: user.id } };
  const active = { status: { not: RegistrationStatus.CANCELLED } };

  const [totalEvents, upcomingEvents, draftEvents, totalRegistrations, checkedInTotal, nextEventRaw, recentRegistrationsRaw] = await Promise.all([
    prisma.event.count({ where: { organizerId: user.id } }),
    prisma.event.count({ where: { organizerId: user.id, status: EventStatus.PUBLISHED, date: { gte: now } } }),
    prisma.event.count({ where: { organizerId: user.id, status: EventStatus.DRAFT } }),
    prisma.registration.count({ where: { ...mine, ...active } }),
    prisma.registration.count({ where: { ...mine, checkedIn: true } }),
    // The event the organizer should be thinking about right now
    prisma.event.findFirst({
      where: { organizerId: user.id, status: EventStatus.PUBLISHED, date: { gte: now } },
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
        create: { name, slug, icon: "🏷️", description: `${name} events`, color: "#DC2229" },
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
        organizerId: user.id,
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
    if (event.status === EventStatus.PUBLISHED) notifySearchEngines([`/events/${event.slug}`, "/events"]);
    return { success: true, event };
  } catch (err) {
    console.error("Failed to create event:", err);
    return { error: "Failed to create event. Please try again." };
  }
}

export async function updateEvent(id: string, data: EventFormData) {
  const user = await getAuthenticatedAdmin();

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

  if (!isSuperAdmin && existingEvent.organizerId !== user.id) {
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
        create: { name, slug, icon: "🏷️", description: `${name} events`, color: "#DC2229" },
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

  const event = await prisma.event.findFirst({
    where: { id, organizerId: user.id },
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
        organizerId: user.id,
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
    notifySearchEngines([`/events/${removed.slug}`, "/events"]); // now a 404: lets engines drop it quickly
    return { success: true };
  } catch (err) {
    console.error("Failed to delete event:", err);
    return { error: "Failed to delete event." };
  }
}

export async function archiveEvent(id: string) {
  const user = await getAuthenticatedAdmin();

  const event = await prisma.event.findFirst({
    where: { id, organizerId: user.id },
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
    organizerId: user.id,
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
    return { events: ranked.slice(skip, skip + perPage), total: ranked.length, hasMore: skip + perPage < ranked.length };
  }

  const [events, total] = await Promise.all([
    prisma.event.findMany({ where, include, orderBy, take: perPage, skip }),
    prisma.event.count({ where }),
  ]);

  return { events, total, hasMore: skip + perPage < total };
}

// ─── Category CRUD ───────────────────────────────────────────────────────────

export async function createCategory(name: string, icon: string, description: string, color: string) {
  await getAuthenticatedAdmin();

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
  await getAuthenticatedAdmin();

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
  await getAuthenticatedAdmin();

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
    const before = await prisma.organizerProfile.findUnique({ where: { userId: user.id }, select: { college: true } });

    await prisma.user.update({
      where: { id: user.id },
      data: { name },
    });

    await prisma.organizerProfile.upsert({
      where: { userId: user.id },
      update: { college, department, position, phone, description, website, instagram, linkedin, address, ...page },
      create: { userId: user.id, college, department, position, phone, description, website, instagram, linkedin, address, ...page },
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
    return { success: true };
  } catch (err) {
    return { error: "Failed to update organizer profile." };
  }
}

export async function getOrganizerProfile() {
  const user = await getAuthenticatedAdmin();
  const profile = (await getAdminUser()).user?.organizerProfile; // already loaded by the cached auth lookup
  return {
    name: user.name || "",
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
    email: user.email,
    emailAlerts: profile?.emailAlerts ?? true,
    weeklyDigest: profile?.weeklyDigest ?? false,
    deletionRequestedAt: profile?.deletionRequestedAt?.toISOString() ?? null,
    verificationStatus: profile?.verificationStatus || "PENDING",
  };
}

// ─── Admin Settings (notifications, password, team, deletion) ──────────────

export async function updateNotificationPrefs(prefs: { emailAlerts: boolean; weeklyDigest: boolean }) {
  const user = await getAuthenticatedAdmin();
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
  const members = await prisma.organizerTeamMember.findMany({
    where: { organizerId: user.id },
    orderBy: { createdAt: "asc" },
  });
  return {
    owner: { name: user.name, email: user.email },
    members: members.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() })),
  };
}

const teamInviteSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  role: z.enum(["ADMIN", "EDITOR", "VIEWER"]),
});

export async function addTeamMember(email: string, role: string) {
  const user = await getAuthenticatedAdmin();
  const parsed = teamInviteSchema.safeParse({ email: email.trim().toLowerCase(), role });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (parsed.data.email === user.email.toLowerCase()) return { error: "You are already the owner." };
  try {
    await prisma.organizerTeamMember.create({
      data: { organizerId: user.id, email: parsed.data.email, role: parsed.data.role },
    });
    revalidatePath("/admin/settings");
    return { success: true };
  } catch (err) {
    if ((err as { code?: string })?.code === "P2002") return { error: "This email is already on your team." };
    return { error: "Failed to add team member." };
  }
}

export async function removeTeamMember(id: string) {
  const user = await getAuthenticatedAdmin();
  await prisma.organizerTeamMember.deleteMany({ where: { id, organizerId: user.id } });
  revalidatePath("/admin/settings");
  return { success: true };
}

export async function requestAccountDeletion() {
  const user = await getAuthenticatedAdmin();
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
    where: { event: { organizerId: user.id } },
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
      where: { event: { organizerId: user.id }, registeredAt: { gte: weekStart } },
      select: { registeredAt: true },
    }),
    prisma.event.findMany({
      where: { organizerId: user.id },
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
  const reg = await prisma.registration.findFirst({
    where: { id: registrationId, event: { organizerId: user.id } }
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
      organizerId: user.id,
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

  const event = await prisma.event.findFirst({
    where: { id: eventId, organizerId: user.id },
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
      organizerId: user.role === "SUPER_ADMIN" ? undefined : user.id,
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
      where: user.role === "SUPER_ADMIN" ? {} : { organizerId: user.id },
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
      organizerId: user.role === "SUPER_ADMIN" ? undefined : user.id,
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
      where: user.role === "SUPER_ADMIN" ? {} : { organizerId: user.id },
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

  const event = await prisma.event.findFirst({
    where: {
      id: eventId,
      ...(user.role === "SUPER_ADMIN" ? {} : { organizerId: user.id }),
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
      organizerId: user.role === "SUPER_ADMIN" ? undefined : user.id,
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
      where: user.role === "SUPER_ADMIN" ? {} : { organizerId: user.id },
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




import crypto from "crypto";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const CIPHER_PREFIX = "v1";

function getEncryptionKey(): Buffer {
  const secret = process.env.CREDENTIALS_ENCRYPTION_KEY || process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("BETTER_AUTH_SECRET (or CREDENTIALS_ENCRYPTION_KEY) is required to encrypt organizer credentials.");
  }
  return crypto.createHash("sha256").update(`collegeevent:org-credentials:v1:${secret}`).digest();
}

export function encryptCredential(plainText: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${CIPHER_PREFIX}:${iv.toString("base64")}:${tag.toString("base64")}:${encrypted.toString("base64")}`;
}

export function decryptCredential(payload: string): string | null {
  try {
    const parts = payload.split(":");
    if (parts.length !== 4 || parts[0] !== CIPHER_PREFIX) return null;
    const [, ivB64, tagB64, dataB64] = parts;
    const key = getEncryptionKey();
    const iv = Buffer.from(ivB64, "base64");
    const tag = Buffer.from(tagB64, "base64");
    const data = Buffer.from(dataB64, "base64");
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

export function generateOrganizerPassword(hint = "org"): string {
  const cleanHint = hint
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 6) || "org";
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$";
  const bytes = crypto.randomBytes(10);
  let suffix = "";
  for (let i = 0; i < bytes.length; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `CE@${cleanHint}-${suffix}`;
}

export async function upsertOrganizerCredential(params: {
  userId: string;
  loginEmail: string;
  plainPassword: string;
}) {
  const encryptedPassword = encryptCredential(params.plainPassword);
  const loginEmail = params.loginEmail.trim().toLowerCase();
  return prisma.organizerCredential.upsert({
    where: { userId: params.userId },
    create: {
      userId: params.userId,
      loginEmail,
      encryptedPassword,
    },
    update: {
      loginEmail,
      encryptedPassword,
    },
  });
}

export async function createOrganizationWithCredentials(input: {
  college: string;
  department: string;
  position: string;
  name: string;
  email: string;
  password?: string;
  address?: string;
  website?: string;
}) {
  const email = input.email.trim().toLowerCase();
  const college = input.college.trim();
  const department = input.department.trim();
  const position = input.position.trim();
  const name = input.name.trim() || `${college} Organizer`;
  const address = input.address?.trim() || null;
  const website = input.website?.trim() || null;

  if (!email || !email.includes("@")) {
    return { error: "Please enter a valid organization login email." };
  }
  if (!college || !department || !position) {
    return { error: "College / organization name, department, and position are required." };
  }

  const plainPassword = input.password?.trim() || generateOrganizerPassword(college);
  if (plainPassword.length < 8) {
    return { error: "Password must be at least 8 characters long." };
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existingUser) {
    return { error: `An account with email ${email} already exists.` };
  }

  const ctx = await auth.$context;
  const passwordHash = await ctx.password.hash(plainPassword);
  const encryptedPassword = encryptCredential(plainPassword);

  const created = await prisma.$transaction(async (tx) => {
    const existingCollege = await tx.college.findFirst({
      where: { name: { equals: college, mode: "insensitive" } },
      select: { id: true },
    });
    if (!existingCollege) {
      await tx.college.create({
        data: { name: college },
      });
    }

    const user = await tx.user.create({
      data: {
        name,
        email,
        emailVerified: true,
        role: "ORGANIZER",
        passwordHash,
      },
      select: { id: true, email: true, name: true },
    });

    await tx.account.create({
      data: {
        userId: user.id,
        accountId: email,
        providerId: "credential",
        password: passwordHash,
      },
    });

    const profile = await tx.organizerProfile.create({
      data: {
        userId: user.id,
        college,
        department,
        position,
        address,
        website,
        verificationStatus: "APPROVED",
      },
      select: { id: true, college: true },
    });

    await tx.organizerCredential.create({
      data: {
        userId: user.id,
        loginEmail: email,
        encryptedPassword,
      },
    });

    return { user, profile };
  });

  return {
    ok: true as const,
    userId: created.user.id,
    organizerProfileId: created.profile.id,
    email,
    password: plainPassword,
  };
}

export async function setOrganizationCredentialPassword(params: {
  userId: string;
  plainPassword: string;
  loginEmail?: string;
}) {
  const plainPassword = params.plainPassword.trim();
  if (plainPassword.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  const target = await prisma.user.findUnique({
    where: { id: params.userId },
    include: {
      organizerProfile: true,
      accounts: { select: { id: true, providerId: true, accountId: true } },
    },
  });

  if (!target || !target.organizerProfile) {
    return { error: "Organization account not found." };
  }

  const nextEmail = (params.loginEmail?.trim().toLowerCase() || target.email).trim().toLowerCase();
  if (!nextEmail.includes("@")) {
    return { error: "Please enter a valid email address." };
  }

  if (nextEmail !== target.email) {
    const emailTaken = await prisma.user.findUnique({
      where: { email: nextEmail },
      select: { id: true },
    });
    if (emailTaken && emailTaken.id !== target.id) {
      return { error: `Email ${nextEmail} is already assigned to another account.` };
    }
  }

  const ctx = await auth.$context;
  const passwordHash = await ctx.password.hash(plainPassword);
  const encryptedPassword = encryptCredential(plainPassword);
  const credAccount = target.accounts.find((a) => a.providerId === "credential");

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: target.id },
      data: {
        email: nextEmail,
        emailVerified: true,
        passwordHash,
      },
    });

    if (credAccount) {
      await tx.account.update({
        where: { id: credAccount.id },
        data: {
          accountId: nextEmail,
          password: passwordHash,
        },
      });
    } else {
      await tx.account.create({
        data: {
          userId: target.id,
          accountId: nextEmail,
          providerId: "credential",
          password: passwordHash,
        },
      });
    }

    await tx.organizerCredential.upsert({
      where: { userId: target.id },
      create: {
        userId: target.id,
        loginEmail: nextEmail,
        encryptedPassword,
      },
      update: {
        loginEmail: nextEmail,
        encryptedPassword,
      },
    });
  });

  return { ok: true as const, userId: target.id, email: nextEmail };
}

export interface OrgEventMetric {
  id: string;
  title: string;
  slug: string;
  status: string;
  date: string;
  eventPageClicks: number;
  registerClicks: number;
  uniqueClickPeople: number;
  onSiteRegistrations: number;
  checkedInCount: number;
  saves: number;
}

export interface OrganizationCredentialRow {
  organizerProfileId: string;
  userId: string;
  name: string;
  college: string;
  department: string;
  position: string;
  verificationStatus: string;
  loginEmail: string;
  password: string | null;
  hasStoredPassword: boolean;
  authProviders: string[];
  createdAt: string;
  updatedAt: string;
  eventsCount: number;
  publishedEventsCount: number;
  eventPageClicks: number;
  registerClicks: number;
  totalClicks: number;
  uniqueClickPeople: number;
  onSiteRegistrations: number;
  totalRegistrations: number;
  checkedInCount: number;
  totalSaves: number;
  orgLoginCount: number;
  activeSessionsCount: number;
  isOnlineNow: boolean;
  lastVisitAt: string | null;
  firstVisitAt: string | null;
  events: OrgEventMetric[];
}

export interface OrganizationHighlight {
  userId: string;
  college: string;
  name: string;
  value: number;
}

export interface OrganizationCredentialsDashboardData {
  organizations: OrganizationCredentialRow[];
  summary: {
    totalOrganizations: number;
    withCredentialsCount: number;
    onlineNowCount: number;
    loggedInAtLeastOnceCount: number;
    totalPlatformClicks: number;
    totalRegisterClicks: number;
    totalEventPageClicks: number;
    totalPlatformRegistrations: number;
    totalPlatformLogins: number;
    topClicksOrg: OrganizationHighlight | null;
    topRegistrationsOrg: OrganizationHighlight | null;
    topLoginsOrg: OrganizationHighlight | null;
  };
}

export async function getOrganizerCredentialsAndAnalytics(): Promise<OrganizationCredentialsDashboardData> {
  const [profiles, events, clickCounts, uniqueClickersPerOrgRows, uniqueClickersPerEventRows, regCounts] =
    await Promise.all([
      prisma.organizerProfile.findMany({
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              createdAt: true,
              totalVisits: true,
              firstVisitAt: true,
              lastVisitAt: true,
              isOnlineNow: true,
              organizerCredential: {
                select: {
                  loginEmail: true,
                  encryptedPassword: true,
                  updatedAt: true,
                },
              },
              accounts: {
                select: { providerId: true },
              },
              _count: {
                select: { sessions: true },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.event.findMany({
        select: {
          id: true,
          title: true,
          slug: true,
          status: true,
          date: true,
          clickCount: true,
          organizerId: true,
          _count: { select: { savedBy: true } },
        },
        orderBy: { date: "desc" },
      }),
      prisma.externalRegistrationClick.groupBy({
        by: ["eventId"],
        _count: { _all: true },
      }),
      prisma.$queryRaw<Array<{ organizerId: string; uniqueUsers: number }>>`
        SELECT e."organizerId", COUNT(DISTINCT c."userId")::int AS "uniqueUsers"
        FROM "ExternalRegistrationClick" c
        INNER JOIN "Event" e ON e.id = c."eventId"
        GROUP BY e."organizerId"
      `,
      prisma.$queryRaw<Array<{ eventId: string; uniqueUsers: number }>>`
        SELECT c."eventId", COUNT(DISTINCT c."userId")::int AS "uniqueUsers"
        FROM "ExternalRegistrationClick" c
        GROUP BY c."eventId"
      `,
      prisma.registration.groupBy({
        by: ["eventId", "checkedIn"],
        where: { status: { not: "CANCELLED" } },
        _count: { _all: true },
      }),
    ]);

  const clicksByEvent = new Map<string, number>();
  for (const row of clickCounts) {
    clicksByEvent.set(row.eventId, row._count._all);
  }

  const uniqueByOrg = new Map<string, number>();
  for (const row of uniqueClickersPerOrgRows) {
    uniqueByOrg.set(row.organizerId, Number(row.uniqueUsers));
  }

  const uniqueByEvent = new Map<string, number>();
  for (const row of uniqueClickersPerEventRows) {
    uniqueByEvent.set(row.eventId, Number(row.uniqueUsers));
  }

  const regsByEvent = new Map<string, { total: number; checkedIn: number }>();
  for (const row of regCounts) {
    const entry = regsByEvent.get(row.eventId) ?? { total: 0, checkedIn: 0 };
    entry.total += row._count._all;
    if (row.checkedIn) entry.checkedIn += row._count._all;
    regsByEvent.set(row.eventId, entry);
  }

  const eventsByOrganizer = new Map<string, typeof events>();
  for (const ev of events) {
    const list = eventsByOrganizer.get(ev.organizerId) ?? [];
    list.push(ev);
    eventsByOrganizer.set(ev.organizerId, list);
  }

  const organizations: OrganizationCredentialRow[] = profiles.map((p) => {
    const orgEvents = eventsByOrganizer.get(p.user.id) ?? [];
    let eventPageClicks = 0;
    let registerClicks = 0;
    let onSiteRegistrations = 0;
    let checkedInCount = 0;
    let totalSaves = 0;
    let publishedEventsCount = 0;

    const eventMetrics: OrgEventMetric[] = orgEvents.map((ev) => {
      const evExtClicks = clicksByEvent.get(ev.id) ?? 0;
      const evUniqueClicks = uniqueByEvent.get(ev.id) ?? 0;
      const evRegs = regsByEvent.get(ev.id) ?? { total: 0, checkedIn: 0 };
      const evSaves = ev._count.savedBy;

      if (ev.status === "PUBLISHED") publishedEventsCount++;
      eventPageClicks += ev.clickCount;
      registerClicks += evExtClicks;
      onSiteRegistrations += evRegs.total;
      checkedInCount += evRegs.checkedIn;
      totalSaves += evSaves;

      return {
        id: ev.id,
        title: ev.title,
        slug: ev.slug,
        status: ev.status,
        date: ev.date.toISOString(),
        eventPageClicks: ev.clickCount,
        registerClicks: evExtClicks,
        uniqueClickPeople: evUniqueClicks,
        onSiteRegistrations: evRegs.total,
        checkedInCount: evRegs.checkedIn,
        saves: evSaves,
      };
    });

    eventMetrics.sort(
      (a, b) =>
        b.registerClicks +
        b.eventPageClicks +
        b.onSiteRegistrations -
        (a.registerClicks + a.eventPageClicks + a.onSiteRegistrations)
    );

    const cred = p.user.organizerCredential;
    const decryptedPassword = cred?.encryptedPassword ? decryptCredential(cred.encryptedPassword) : null;
    const orgLoginCount = Math.max(p.user.totalVisits, p.user._count.sessions);

    return {
      organizerProfileId: p.id,
      userId: p.user.id,
      name: p.user.name,
      college: p.college,
      department: p.department,
      position: p.position,
      verificationStatus: p.verificationStatus,
      loginEmail: cred?.loginEmail ?? p.user.email,
      password: decryptedPassword,
      hasStoredPassword: !!decryptedPassword,
      authProviders: Array.from(new Set(p.user.accounts.map((a) => a.providerId))),
      createdAt: p.createdAt.toISOString(),
      updatedAt: (cred?.updatedAt ?? p.updatedAt).toISOString(),
      eventsCount: orgEvents.length,
      publishedEventsCount,
      eventPageClicks,
      registerClicks,
      totalClicks: eventPageClicks + registerClicks,
      uniqueClickPeople: uniqueByOrg.get(p.user.id) ?? 0,
      onSiteRegistrations,
      totalRegistrations: onSiteRegistrations + registerClicks,
      checkedInCount,
      totalSaves,
      orgLoginCount,
      activeSessionsCount: p.user._count.sessions,
      isOnlineNow: p.user.isOnlineNow,
      lastVisitAt: p.user.lastVisitAt?.toISOString() ?? null,
      firstVisitAt: p.user.firstVisitAt?.toISOString() ?? null,
      events: eventMetrics,
    };
  });

  const bestBy = (selector: (o: OrganizationCredentialRow) => number): OrganizationHighlight | null => {
    let best: OrganizationCredentialRow | null = null;
    for (const org of organizations) {
      if (selector(org) > (best ? selector(best) : 0)) {
        best = org;
      }
    }
    return best ? { userId: best.userId, college: best.college, name: best.name, value: selector(best) } : null;
  };

  return {
    organizations,
    summary: {
      totalOrganizations: organizations.length,
      withCredentialsCount: organizations.filter((o) => o.hasStoredPassword).length,
      onlineNowCount: organizations.filter((o) => o.isOnlineNow).length,
      loggedInAtLeastOnceCount: organizations.filter((o) => o.orgLoginCount > 0).length,
      totalPlatformClicks: organizations.reduce((sum, o) => sum + o.totalClicks, 0),
      totalRegisterClicks: organizations.reduce((sum, o) => sum + o.registerClicks, 0),
      totalEventPageClicks: organizations.reduce((sum, o) => sum + o.eventPageClicks, 0),
      totalPlatformRegistrations: organizations.reduce((sum, o) => sum + o.totalRegistrations, 0),
      totalPlatformLogins: organizations.reduce((sum, o) => sum + o.orgLoginCount, 0),
      topClicksOrg: bestBy((o) => o.totalClicks),
      topRegistrationsOrg: bestBy((o) => o.totalRegistrations),
      topLoginsOrg: bestBy((o) => o.orgLoginCount),
    },
  };
}

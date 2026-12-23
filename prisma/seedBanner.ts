import { existsSync, readFileSync } from "fs";
import { randomUUID } from "crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import type { Prisma } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { createOrganizationWithCredentials, generateOrganizerPassword, upsertOrganizerCredential } from "../src/lib/organizer-credentials";

export const NO_LIMIT = 1_000_000;

function detectImageType(buf: Buffer): { ext: string; contentType: string } {
  if (buf[0] === 0xff && buf[1] === 0xd8) return { ext: "jpg", contentType: "image/jpeg" };
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47)
    return { ext: "png", contentType: "image/png" };
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP")
    return { ext: "webp", contentType: "image/webp" };
  return { ext: "png", contentType: "image/png" };
}

/** Uploads a local poster image to Neon Object Storage S3 and returns its public URL. */
export async function uploadBanner(organizerId: string, filePath: string): Promise<string> {
  if (!existsSync(filePath)) throw new Error(`Missing poster file: ${filePath}`);
  const bucket = process.env.NEON_STORAGE_BUCKET;
  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  if (!bucket || !endpoint) throw new Error("NEON_STORAGE_BUCKET / AWS_ENDPOINT_URL_S3 not set");

  const body = readFileSync(filePath);
  const { ext, contentType } = detectImageType(body);
  const key = `events/${organizerId}/${randomUUID()}.${ext}`;

  await new S3Client({ forcePathStyle: true }).send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return `${endpoint}/${bucket}/${key}`;
}

export interface BannerEventInput {
  slug: string;
  title: string;
  description: string;
  date: Date;
  location: string;
  teamMinSize: number;
  teamMaxSize: number;
  eventType?: "INDIVIDUAL" | "TEAM";
  organizerId: string;
  categoryId: string;
  posterFile: string;
  replaceBanner?: boolean;
  buildDetails: (imageUrl: string) => Prisma.InputJsonObject;
}

/** Idempotently creates or updates a published team event and ensures its Neon S3 hero banner. */
export async function upsertBannerEvent(input: BannerEventInput): Promise<void> {
  const existing = await prisma.event.findUnique({
    where: { slug: input.slug },
    include: { images: true },
  });

  const existingUrl = existing?.images.find((i) => i.isHero)?.url || existing?.images[0]?.url;
  const imageUrl =
    input.replaceBanner || !existingUrl
      ? await uploadBanner(input.organizerId, input.posterFile)
      : existingUrl;

  const eventType = input.eventType ?? "TEAM";

  const details = input.buildDetails(imageUrl);

  if (existing) {
    await prisma.$transaction([
      ...(input.replaceBanner || existing.images.length === 0
        ? [
            prisma.eventImage.deleteMany({ where: { eventId: existing.id } }),
            prisma.eventImage.create({ data: { eventId: existing.id, url: imageUrl, isHero: true } }),
          ]
        : []),
      prisma.event.update({
        where: { id: existing.id },
        data: {
          title: input.title,
          description: input.description,
          date: input.date,
          location: input.location,
          status: "PUBLISHED",
          isClosed: false,
          eventType,
          teamMinSize: input.teamMinSize,
          teamMaxSize: input.teamMaxSize,
          categoryId: input.categoryId,
          details,
        },
      }),
    ]);
    console.log("updated:", input.slug, imageUrl);
    return;
  }

  const created = await prisma.event.create({
    data: {
      slug: input.slug,
      title: input.title,
      description: input.description,
      date: input.date,
      location: input.location,
      capacity: NO_LIMIT,
      status: "PUBLISHED",
      isClosed: false,
      eventType,
      teamMinSize: input.teamMinSize,
      teamMaxSize: input.teamMaxSize,
      details,
      organizerId: input.organizerId,
      categoryId: input.categoryId,
      images: { create: { url: imageUrl, isHero: true } },
    },
    select: { id: true, slug: true },
  });
  console.log("created:", created.slug, imageUrl);
}

/**
 * Finds or creates an organizer user + OrganizerProfile and always persists its encrypted
 * login credentials in OrganizerCredential so Super Admin can inspect or impersonate it.
 */
export async function ensureSeedOrganizer(params: {
  email: string;
  name: string;
  college: string;
  department: string;
  position: string;
  address?: string;
  website?: string;
  password?: string;
}) {
  const email = params.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({
    where: { email },
    include: { organizerProfile: true, organizerCredential: true },
  });

  if (existing?.organizerProfile) {
    if (!existing.organizerCredential && params.password) {
      await upsertOrganizerCredential({
        userId: existing.id,
        loginEmail: email,
        plainPassword: params.password,
      });
    }
    return existing.id;
  }

  const res = await createOrganizationWithCredentials({
    email,
    name: params.name,
    college: params.college,
    department: params.department,
    position: params.position,
    address: params.address,
    website: params.website,
    password: params.password || generateOrganizerPassword(params.college),
  });

  if ("error" in res) {
    throw new Error(res.error);
  }
  return res.userId;
}

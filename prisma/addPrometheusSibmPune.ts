// Idempotent seed/upsert for SIBM Pune + Prometheus – Product Management Challenge | Transcend 2027.
// Run: npx tsx prisma/addPrometheusSibmPune.ts
import "dotenv/config";
import { existsSync, readFileSync } from "fs";
import { randomBytes, randomUUID } from "crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { prisma } from "../src/lib/prisma";
import { auth } from "../src/lib/auth";

const NO_LIMIT = 1_000_000;
const POSTER_FILE =
  "/Users/vish/.gemini/antigravity-cli/brain/a116ca73-7b0e-4f31-990a-1fb38788167c/scratch/official-posters/prometheus.bin";

const COLLEGE = "Symbiosis Institute of Business Management (SIBM), Pune";
const ORGANIZER_EMAIL = "sibmpune@collegeevent.in";
const SLUG = "prometheus-product-management-challenge-transcend-2027-sibm-pune";
const TITLE = "Prometheus – Product Management Challenge | Transcend 2027";
const LOCATION = "Symbiosis Institute of Business Management (SIBM), Lavale Hilltop Campus, Pune";
const EXTERNAL_URL = "https://unstop.com/competitions/prometheus-transcend-2027-sibm-pune-1842564";

const SHORT_DESCRIPTION =
  "National-level product management case competition by PMT Club, SIBM Pune. ₹35,000 prize pool, teams of 2–3. Reg. closes 17 Dec 2026.";

const DESCRIPTION = `PROMETHEUS – PRODUCT MANAGEMENT CHALLENGE | TRANSCEND 2027

Prometheus, organised by SIBM Pune, is a national-level product management case competition where creativity, strategic thinking and business skills come together.

The Challenge:
• Round 1 – The Product Quest: Answer 30 questions in a 15-minute product management quiz.
• Round 2 – Product CTRL: Shortlisted teams develop a 5-slide solution for a given case study, along with supporting documents.
• Round 3 – Product Genesis: Offline final round at SIBM Pune Hilltop Campus.

Prize Pool: ₹35,000
• Winner: ₹25,000 Cash + Certificate
• First Runner-Up: ₹10,000 Cash + Certificate
• Participation Certificates for participants.

Team Size: 2–3 Members

Competition Timeline:
• Round 1: December 3–17, 2026
• Round 2: December 18–25, 2026
• Final Round: January 15–17, 2027

Venue: Symbiosis Institute of Business Management (SIBM), Lavale Hilltop Campus, Pune.
Eligibility: Postgraduate, Engineering, Management, Arts, Commerce, Science and other students.
Organised by: Product Management and Technology Club, SIBM Pune, as part of Transcend 2027.

Important Note: Registration closes on 17 December 2026 at 11:59 PM IST.

Register Now: ${EXTERNAL_URL}`;

function detectImageType(buf: Buffer): { ext: string; contentType: string } {
  if (buf[0] === 0xff && buf[1] === 0xd8) return { ext: "jpg", contentType: "image/jpeg" };
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47)
    return { ext: "png", contentType: "image/png" };
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP")
    return { ext: "webp", contentType: "image/webp" };
  return { ext: "png", contentType: "image/png" };
}

async function uploadBanner(organizerId: string, filePath: string): Promise<string> {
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

async function ensureSibmOrganizer() {
  await prisma.college.upsert({ where: { name: COLLEGE }, update: {}, create: { name: COLLEGE } });

  if (!(await prisma.user.findUnique({ where: { email: ORGANIZER_EMAIL } }))) {
    await auth.api.signUpEmail({
      body: { email: ORGANIZER_EMAIL, password: randomBytes(16).toString("hex"), name: COLLEGE },
    });
  }

  return prisma.user.update({
    where: { email: ORGANIZER_EMAIL },
    data: {
      role: "ORGANIZER",
      emailVerified: true,
      organizerProfile: {
        upsert: {
          create: {
            college: COLLEGE,
            department: "Product Management and Technology Club",
            position: "Transcend 2027 Committee",
            address: "Lavale Hilltop Campus, Pune, Maharashtra",
            website: "https://www.sibm.edu",
            description:
              "Symbiosis Institute of Business Management (SIBM), Pune — constituent of Symbiosis International (Deemed University), Lavale Hilltop Campus, Pune.",
            verificationStatus: "APPROVED",
            approvedAt: new Date(),
          },
          update: {
            college: COLLEGE,
            department: "Product Management and Technology Club",
            position: "Transcend 2027 Committee",
            address: "Lavale Hilltop Campus, Pune, Maharashtra",
            website: "https://www.sibm.edu",
            verificationStatus: "APPROVED",
          },
        },
      },
    },
    select: { id: true, email: true },
  });
}

(async () => {
  const category = await prisma.category.findUnique({ where: { slug: "startup" }, select: { id: true } });
  if (!category) throw new Error("Missing category: startup");

  const organizer = await ensureSibmOrganizer();
  const existing = await prisma.event.findUnique({
    where: { slug: SLUG },
    include: { images: true },
  });

  const imageUrl = existing?.images.find((i) => i.isHero)?.url || existing?.images[0]?.url || (await uploadBanner(organizer.id, POSTER_FILE));

  const details = {
    basic: {
      title: TITLE,
      slug: SLUG,
      category: category.id,
      shortDescription: SHORT_DESCRIPTION,
      description: DESCRIPTION,
      tags: ["Product Management", "Case Competition", "Transcend 2027", "SIBM Pune", "Pune"],
      visibility: "PUBLIC",
      isFeatured: false,
    },
    media: { banner: imageUrl },
    rules: {
      eligibility:
        "Postgraduate, Engineering, Management, Arts, Commerce, Science and other students. Teams of 2–3 members. Registration closes on 17 December 2026 at 11:59 PM IST.",
      instructions: `Register on the official portal before 17 December 2026, 11:59 PM IST: ${EXTERNAL_URL}`,
      judgingCriteria: "",
      prizes: [
        { title: "Winner", cashPrize: 25000, goodies: "₹25,000 Cash + Certificate" },
        { title: "First Runner-Up", cashPrize: 10000, goodies: "₹10,000 Cash + Certificate" },
        { title: "Participants", goodies: "Participation Certificates" },
      ],
      faqs: [
        {
          question: "What are the competition rounds?",
          answer:
            "Round 1 (Dec 3–17, 2026): 30-question, 15-minute online product management quiz. Round 2 (Dec 18–25, 2026): 5-slide case solution submission with supporting documents. Round 3 (Jan 15–17, 2027): Offline finals at SIBM Pune Hilltop Campus.",
        },
        {
          question: "When does registration close?",
          answer: "17 December 2026 at 11:59 PM IST.",
        },
      ],
    },
    venue: {
      venueType: "OFFLINE",
      venueLocation: LOCATION,
      address: LOCATION,
      googleMapsLink: `https://maps.google.com/?q=${encodeURIComponent(LOCATION)}`,
    },
    contact: {
      coordinatorName: "Product Management and Technology Club, SIBM Pune",
      coordinatorEmail: organizer.email,
      coordinatorPhone: "",
      website: EXTERNAL_URL,
    },
    pricing: { fee: 0, isFree: true, payAtVenue: false, ticketingEnabled: false },
    schedule: {
      registrationOpens: new Date("2026-12-03T00:00:00+05:30").toISOString(),
      registrationCloses: new Date("2026-12-17T23:59:00+05:30").toISOString(),
      start: new Date("2027-01-15T09:00:00+05:30").toISOString(),
      end: new Date("2027-01-17T18:00:00+05:30").toISOString(),
      timezone: "Asia/Kolkata",
    },
    registration: {
      isTeam: true,
      minTeamSize: 2,
      maxTeamSize: 3,
      maxRegistrations: NO_LIMIT,
      hideSeats: true,
      externalUrl: EXTERNAL_URL,
    },
    certificates: { autoGenerate: false },
  };

  if (existing) {
    await prisma.event.update({
      where: { id: existing.id },
      data: {
        title: TITLE,
        description: DESCRIPTION,
        date: new Date("2027-01-15T09:00:00+05:30"),
        location: LOCATION,
        status: "PUBLISHED",
        isClosed: false,
        eventType: "TEAM",
        teamMinSize: 2,
        teamMaxSize: 3,
        categoryId: category.id,
        details,
        ...(existing.images.length === 0 ? { images: { create: { url: imageUrl, isHero: true } } } : {}),
      },
    });
    console.log("updated:", SLUG, imageUrl);
  } else {
    const created = await prisma.event.create({
      data: {
        slug: SLUG,
        title: TITLE,
        description: DESCRIPTION,
        date: new Date("2027-01-15T09:00:00+05:30"),
        location: LOCATION,
        capacity: NO_LIMIT,
        status: "PUBLISHED",
        isClosed: false,
        eventType: "TEAM",
        teamMinSize: 2,
        teamMaxSize: 3,
        details,
        organizerId: organizer.id,
        categoryId: category.id,
        images: { create: { url: imageUrl, isHero: true } },
      },
      select: { id: true, slug: true },
    });
    console.log("created:", created.slug, imageUrl);
  }

  process.exit(0);
})();

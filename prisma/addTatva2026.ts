// One-off: register Chetana College + approved organizer and list "TATVA 2026 | Heist in the Lost City".
// Safe to re-run: upserts college, organizer, and event by slug, reusing any existing hero poster URL.
// Run: npx tsx prisma/addTatva2026.ts /path/to/poster.jpg
import "dotenv/config";
import { readFileSync } from "fs";
import { randomBytes, randomUUID } from "crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { prisma } from "../src/lib/prisma";
import { auth } from "../src/lib/auth";

const SLUG = "tatva-2026-heist-in-the-lost-city";
const COLLEGE = "Chetana College";
const ORGANIZER_EMAIL = "chetanacollege@collegeevent.in";
const EXTERNAL_URL = "https://tatva26.chetanacollege.in/";
const POSTER = process.argv[2];
const START = "2026-12-17T07:30:00+05:30";
const TITLE = "TATVA 2026 | Heist in the Lost City";
const LOCATION = "Chetana College, Bandra East, Mumbai";
const NO_LIMIT = 1_000_000;

const DESCRIPTION = `TATVA 2026 | HEIST IN THE LOST CITY

Get ready for an unforgettable college festival packed with exciting competitions, creativity, gaming and innovation!

Venue: Chetana College, Bandra East, Mumbai
Date: 17 December 2026
Time: 7:30 AM onwards

What's Happening?
• Coding – Code Dual
• UI/UX Design – FigmaCraft
• BGMI – The Last Crew Standing
• Finance – Money Moves
• Entrepreneurship – The Final Verdict (Shark Tank)

Across the fest zones: IT Gaming Fortress, Sports Arena, Vigyan Mela, Media Envoy, Finance Council, and Fine Art Keep.

Whether you're a tech enthusiast, gamer, designer or aspiring entrepreneur, there's something for you! Bring your friends, showcase your skills and be part of the adventure.

Explore events & register on the official portal: ${EXTERNAL_URL}

Explore. Collaborate. Create. Lead.`;

const FAQS = [
  {
    question: "Where do I register for TATVA 2026 competitions?",
    answer: `Registrations for all tracks happen on the official TATVA 2026 website (${EXTERNAL_URL}). Use the Register Now button on this page to go there.`,
  },
  {
    question: "What are the featured competitions?",
    answer: "Highlights include Coding (Code Dual), UI/UX Design (FigmaCraft), BGMI (The Last Crew Standing), Finance (Money Moves), and Entrepreneurship (The Final Verdict – Shark Tank), alongside Sports Arena, Vigyan Mela, Media Envoy, and Fine Art Keep.",
  },
  {
    question: "When and where is the fest taking place?",
    answer: "17 December 2026 from 7:30 AM onwards at Chetana College, Bandra East, Mumbai.",
  },
];

async function uploadPoster(organizerId: string) {
  const bucket = process.env.NEON_STORAGE_BUCKET;
  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  if (!bucket || !endpoint) throw new Error("NEON_STORAGE_BUCKET / AWS_ENDPOINT_URL_S3 not set");
  const key = `events/${organizerId}/${randomUUID()}.jpg`;
  await new S3Client({ forcePathStyle: true }).send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: readFileSync(POSTER),
      ContentType: "image/jpeg",
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return `${endpoint}/${bucket}/${key}`;
}

async function ensureChetanaOrganizer() {
  await prisma.college.upsert({ where: { name: COLLEGE }, update: {}, create: { name: COLLEGE } });

  if (!(await prisma.user.findUnique({ where: { email: ORGANIZER_EMAIL } }))) {
    const password = process.env.CHETANA_PASSWORD || randomBytes(16).toString("hex");
    await auth.api.signUpEmail({
      body: { email: ORGANIZER_EMAIL, password, name: COLLEGE },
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
            department: "Student Council",
            position: "Fest Committee",
            address: "Bandra East, Mumbai",
            website: EXTERNAL_URL,
            description:
              "Chetana's Hazarimal Somani College of Commerce and Economics & Smt. Kusumtai Chaudhari College of Arts (Autonomous), Bandra East, Mumbai. Re-accredited by NAAC with 'A' Grade and ISO 21001:2018 Certified.",
            pageTagline: "Explore. Collaborate. Create. Lead.",
            pageCredentials: [
              { label: "NAAC Re-accredited", detail: "'A' Grade (Autonomous)" },
              { label: "ISO Certified", detail: "ISO 21001 : 2018" },
              { label: "Legacy", detail: "50 Years of Excellence" },
            ],
            pageAccent: "#0B3B8C",
            verificationStatus: "APPROVED",
            approvedAt: new Date(),
          },
          update: {
            college: COLLEGE,
            address: "Bandra East, Mumbai",
            website: EXTERNAL_URL,
            pageAccent: "#0B3B8C",
            verificationStatus: "APPROVED",
          },
        },
      },
    },
    select: { id: true, email: true },
  });
}

(async () => {
  const organizer = await ensureChetanaOrganizer();
  const category = await prisma.category.findUniqueOrThrow({ where: { slug: "technical" }, select: { id: true } });

  const existing = await prisma.event.findUnique({
    where: { slug: SLUG },
    select: { id: true, images: { where: { isHero: true }, select: { url: true } } },
  });

  const banner = existing?.images[0]?.url ?? (POSTER ? await uploadPoster(organizer.id) : "");
  if (!banner) throw new Error("Pass the poster path: npx tsx prisma/addTatva2026.ts /path/to/poster.jpg");

  const startIso = new Date(START).toISOString();
  const details = {
    basic: {
      title: TITLE,
      slug: SLUG,
      category: category.id,
      shortDescription:
        "Chetana College's flagship fest: Coding (Code Dual), UI/UX Design (FigmaCraft), BGMI, Finance (Money Moves) & Shark Tank. 17 Dec, Bandra East.",
      description: DESCRIPTION,
      tags: ["TATVA 2026", "Chetana College", "Coding", "UI/UX", "BGMI", "Finance", "Entrepreneurship"],
      visibility: "PUBLIC",
      isFeatured: true,
    },
    media: { banner },
    rules: {
      eligibility: "Open to college students. Check tatva26.chetanacollege.in for track-specific rules and team sizes.",
      instructions: `Explore all events and complete your registration on the official TATVA 2026 portal: ${EXTERNAL_URL}`,
      judgingCriteria: "",
      prizes: [],
      faqs: FAQS,
    },
    venue: {
      venueType: "OFFLINE",
      venueLocation: LOCATION,
      address: LOCATION,
      googleMapsLink: "https://maps.google.com/?q=Chetana+College+Bandra+East+Mumbai",
    },
    contact: {
      coordinatorName: "TATVA 2026 Team, Chetana College",
      coordinatorEmail: organizer.email,
      coordinatorPhone: "",
      website: EXTERNAL_URL,
    },
    pricing: { fee: 0, isFree: true, payAtVenue: false, ticketingEnabled: false },
    schedule: {
      registrationOpens: new Date().toISOString(),
      registrationCloses: "",
      start: startIso,
      end: "",
      timezone: "Asia/Kolkata",
    },
    registration: {
      isTeam: false,
      minTeamSize: 1,
      maxTeamSize: 1,
      maxRegistrations: NO_LIMIT,
      hideSeats: true,
      externalUrl: EXTERNAL_URL,
    },
    certificates: { autoGenerate: false },
  };

  const data = {
    title: TITLE,
    description: DESCRIPTION,
    date: new Date(START),
    location: LOCATION,
    capacity: NO_LIMIT,
    status: "PUBLISHED" as const,
    isClosed: false,
    eventType: "INDIVIDUAL",
    teamMinSize: 1,
    teamMaxSize: 1,
    details,
    organizerId: organizer.id,
    categoryId: category.id,
  };

  const ev = existing
    ? await prisma.event.update({ where: { id: existing.id }, data })
    : await prisma.event.create({ data: { ...data, slug: SLUG, images: { create: { url: banner, isHero: true } } } });

  console.log(existing ? "updated" : "created", ev.slug, ev.id, banner);
  process.exit(0);
})();

// Idempotent seed/upsert for Asia Hackathon 2027 by Dyso Medias.
// Run: npx tsx prisma/addAsiaHackathon2027.ts
import "dotenv/config";
import { randomBytes } from "crypto";
import { prisma } from "../src/lib/prisma";
import { auth } from "../src/lib/auth";
import { NO_LIMIT, upsertBannerEvent } from "./seedBanner";

const POSTER_FILE =
  "/Users/vish/.gemini/antigravity-cli/brain/97b503c1-515d-4c8d-b911-1428cc3ceef5/scratch/asia-hackathon-2027.jpg";

const ORGANIZER_NAME = "Dyso Medias";
const ORGANIZER_EMAIL = "dysomedias@collegeevent.in";
const SLUG = "asia-hackathon-2027-dyso-medias";
const TITLE = "Asia Hackathon 2027";
const EXTERNAL_URL = "https://dyso.in/";
const LOCATION = "Online · Nationwide (Dyso Medias)";

async function ensureDysoOrganizer() {
  await prisma.college.upsert({ where: { name: ORGANIZER_NAME }, update: {}, create: { name: ORGANIZER_NAME } });

  if (!(await prisma.user.findUnique({ where: { email: ORGANIZER_EMAIL } }))) {
    await auth.api.signUpEmail({
      body: { email: ORGANIZER_EMAIL, password: randomBytes(16).toString("hex"), name: ORGANIZER_NAME },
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
            college: ORGANIZER_NAME,
            department: "Events & Competitions",
            position: "Program Team",
            address: "Online, India",
            website: EXTERNAL_URL,
            description:
              "Dyso Medias (@dyso_medias) — Creative | Media | Connect, organising student hackathons, coding challenges and innovation competitions.",
            verificationStatus: "APPROVED",
            approvedAt: new Date(),
          },
          update: {
            college: ORGANIZER_NAME,
            website: EXTERNAL_URL,
            verificationStatus: "APPROVED",
          },
        },
      },
    },
    select: { id: true, email: true },
  });
}

(async () => {
  const category = await prisma.category.findUnique({ where: { slug: "hackathons" }, select: { id: true } });
  if (!category) throw new Error("Missing category: hackathons");

  const organizer = await ensureDysoOrganizer();

  await upsertBannerEvent({
    slug: SLUG,
    title: TITLE,
    description: `Ready to compete and win ₹12,000? Join ASIA HACKATHON 2027 — a national-level online hackathon by Dyso Medias where student innovators build impactful projects and showcase their coding skills.

Event Details:
• Organiser: Dyso Medias (@dyso_medias)
• Date: 3 January 2027
• Mode: Online
• Participation: Individual
• Registration Fee: FREE

Cash Prizes & Rewards (₹12,000 Total):
• Winner: ₹6,000
• 1st Runner-up: ₹4,000
• 2nd Runner-up: ₹2,000
• Plus exciting rewards for top performers

Innovate. Build. Make an Impact.`,
    date: new Date("2027-01-03T09:00:00+05:30"),
    location: LOCATION,
    eventType: "INDIVIDUAL",
    teamMinSize: 1,
    teamMaxSize: 1,
    organizerId: organizer.id,
    categoryId: category.id,
    posterFile: POSTER_FILE,
    replaceBanner: true,
    buildDetails: (imageUrl) => ({
      basic: {
        title: TITLE,
        slug: SLUG,
        category: category.id,
        shortDescription:
          "National-level online hackathon by Dyso Medias on 3 January 2027. ₹12,000 cash prizes (Winner ₹6,000, 1st Runner-up ₹4,000, 2nd Runner-up ₹2,000), individual participation, free registration.",
        description: "",
        tags: ["Hackathon", "Coding Challenge", "Online", "Individual", "Dyso Medias", "2027"],
        visibility: "PUBLIC",
        isFeatured: false,
      },
      media: { banner: imageUrl },
      rules: {
        eligibility: "Open to student innovators and developers across India. Individual participation.",
        instructions: `Register free via the official Dyso Medias portal before 3 January 2027: ${EXTERNAL_URL}`,
        prizes: [
          { title: "Winner", cashPrize: 6000, goodies: "₹6,000 Cash + Exciting Rewards" },
          { title: "1st Runner-up", cashPrize: 4000, goodies: "₹4,000 Cash + Exciting Rewards" },
          { title: "2nd Runner-up", cashPrize: 2000, goodies: "₹2,000 Cash + Exciting Rewards" },
        ],
        faqs: [
          {
            question: "What is the format, date, and participation type?",
            answer:
              "Asia Hackathon 2027 is an online national-level hackathon held on 3 January 2027. Participation is individual and registration is completely free.",
          },
          {
            question: "How do I register?",
            answer: `Visit ${EXTERNAL_URL} or click Register on this page to complete your free registration.`,
          },
        ],
      },
      venue: {
        venueType: "ONLINE",
        venueLocation: LOCATION,
        address: "Online",
        platform: "Dyso Medias Portal (dyso.in)",
      },
      contact: {
        coordinatorName: "Dyso Medias (@dyso_medias)",
        coordinatorEmail: organizer.email,
        coordinatorPhone: "",
        website: EXTERNAL_URL,
      },
      pricing: { fee: 0, isFree: true, payAtVenue: false, ticketingEnabled: false },
      schedule: {
        registrationOpens: new Date("2026-12-15T00:00:00+05:30").toISOString(),
        registrationCloses: new Date("2027-01-02T23:59:00+05:30").toISOString(),
        start: new Date("2027-01-03T09:00:00+05:30").toISOString(),
        end: new Date("2027-01-03T23:59:00+05:30").toISOString(),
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
    }),
  });

  process.exit(0);
})();

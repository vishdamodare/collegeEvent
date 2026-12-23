// Idempotent seed/upsert for SIBM Pune + Transcend 2027 competitions (Prometheus & Chrysalis).
// Run: npx tsx prisma/addPrometheusSibmPune.ts
import "dotenv/config";
import { randomBytes } from "crypto";
import { prisma } from "../src/lib/prisma";
import { auth } from "../src/lib/auth";
import { NO_LIMIT, upsertBannerEvent } from "./seedBanner";

const POSTER_DIR =
  "/Users/vish/.gemini/antigravity-cli/brain/a116ca73-7b0e-4f31-990a-1fb38788167c/scratch/official-posters";

const COLLEGE = "Symbiosis Institute of Business Management (SIBM), Pune";
const ORGANIZER_EMAIL = "sibmpune@collegeevent.in";
const LOCATION = "Symbiosis Institute of Business Management (SIBM), Lavale Hilltop Campus, Pune";

interface SibmEventSpec {
  slug: string;
  title: string;
  posterFile: string;
  externalUrl: string;
  coordinatorName: string;
  shortDescription: string;
  description: string;
  tags: string[];
  roundsAnswer: string;
}

const EVENTS: SibmEventSpec[] = [
  {
    slug: "prometheus-product-management-challenge-transcend-2027-sibm-pune",
    title: "Prometheus – Product Management Challenge | Transcend 2027",
    posterFile: `${POSTER_DIR}/prometheus-wide.png`,
    externalUrl: "https://unstop.com/competitions/prometheus-transcend-2027-sibm-pune-1842564",
    coordinatorName: "Product Management and Technology Club, SIBM Pune",
    shortDescription:
      "National-level product management case competition by PMT Club, SIBM Pune. ₹35,000 prize pool, teams of 2–3. Reg. closes 17 Dec 2026.",
    description: `Prometheus, organised by the Product Management and Technology Club at SIBM Pune as part of Transcend 2027, is a national-level product management case competition where creativity, strategic thinking and business skills come together.

The Challenge:
• Round 1 – The Product Quest: Answer 30 questions in a 15-minute product management quiz.
• Round 2 – Product CTRL: Shortlisted teams develop a 5-slide solution for a given case study, along with supporting documents.
• Round 3 – Product Genesis: Offline final round at SIBM Pune Hilltop Campus.

Event Details:
• Organiser: Product Management and Technology Club, SIBM Pune (Transcend 2027)
• Team Size: 2–3 Members
• Eligibility: Postgraduate, Engineering, Management, Arts, Commerce, Science and other students.
• Registration Deadline: 17 December 2026 at 11:59 PM IST

Competition Timeline:
• Round 1: December 3–17, 2026
• Round 2: December 18–25, 2026
• Final Round: January 15–17, 2027`,
    tags: ["Product Management", "Case Competition", "Transcend 2027", "SIBM Pune", "Pune"],
    roundsAnswer:
      "Round 1 (Dec 3–17, 2026): 30-question, 15-minute online product management quiz. Round 2 (Dec 18–25, 2026): 5-slide case solution submission with supporting documents. Round 3 (Jan 15–17, 2027): Offline finals at SIBM Pune Hilltop Campus.",
  },
  {
    slug: "chrysalis-the-changemakers-transcend-2027-sibm-pune",
    title: "Chrysalis – The Changemakers | Transcend 2027",
    posterFile: `${POSTER_DIR}/chrysalis-wide.png`,
    externalUrl: "https://unstop.com/competitions/chrysalis-transcend-2027-sibm-pune-1818382",
    coordinatorName: "Vitaraka – The Big 5 Club, SIBM Pune",
    shortDescription:
      "Competition by Vitaraka – The Big 5 Club, SIBM Pune testing analytical and strategic skills. ₹35,000 prize pool, teams of 2–3. Reg. closes 17 Dec 2026.",
    description: `Chrysalis, organised by Vitaraka – The Big 5 Club at SIBM Pune as part of Transcend 2027, is a national-level competition that tests your knowledge, analytical abilities and strategic thinking through quizzes, case studies and an offline finale.

The Challenge:
• Round 1 – The First Frontier: Answer 15 questions in a 15-minute quiz. There is negative marking of 0.25 for incorrect answers.
• Round 2 – The Cosmic Clues: Shortlisted teams must submit a 3-slide PPT solution for the given case study (excluding introduction and thank-you slides).
• Round 3 – The Ultimate Odyssey: Offline final round at SIBM Pune Hilltop Campus, where top teams will compete.

Event Details:
• Organiser: Vitaraka – The Big 5 Club, SIBM Pune (Transcend 2027)
• Team Size: 2–3 Members
• Eligibility: Postgraduate, Engineering, Management, Arts, Commerce, Science and other students.
• Registration Deadline: 17 December 2026 at 11:59 PM IST

Competition Timeline:
• Round 1: December 3–17, 2026
• Round 2: December 18–25, 2026
• Final Round: January 15–17, 2027`,
    tags: ["Strategy", "Case Study", "Quiz", "Transcend 2027", "SIBM Pune", "Pune"],
    roundsAnswer:
      "Round 1 (Dec 3–17, 2026): 15-question, 15-minute quiz with 0.25 negative marking. Round 2 (Dec 18–25, 2026): 3-slide PPT case solution (excluding intro and thank-you slides). Round 3 (Jan 15–17, 2027): Offline finals at SIBM Pune Hilltop Campus.",
  },
];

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
            department: "Transcend 2027 Committee",
            position: "Co-Curricular Team",
            address: "Lavale Hilltop Campus, Pune, Maharashtra",
            website: "https://www.sibm.edu",
            description:
              "Symbiosis Institute of Business Management (SIBM), Pune — constituent of Symbiosis International (Deemed University), Lavale Hilltop Campus, Pune.",
            verificationStatus: "APPROVED",
            approvedAt: new Date(),
          },
          update: {
            college: COLLEGE,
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
  for (const spec of EVENTS) {
    await upsertBannerEvent({
      slug: spec.slug,
      title: spec.title,
      description: spec.description,
      date: new Date("2027-01-15T09:00:00+05:30"),
      location: LOCATION,
      teamMinSize: 2,
      teamMaxSize: 3,
      organizerId: organizer.id,
      categoryId: category.id,
      posterFile: spec.posterFile,
      buildDetails: (imageUrl) => ({
        basic: {
          title: spec.title,
          slug: spec.slug,
          category: category.id,
          shortDescription: spec.shortDescription,
          description: spec.description,
          tags: spec.tags,
          visibility: "PUBLIC",
          isFeatured: false,
        },
        media: { banner: imageUrl },
        rules: {
          eligibility:
            "Postgraduate, Engineering, Management, Arts, Commerce, Science and other students. Teams of 2–3 members. Registration closes on 17 December 2026 at 11:59 PM IST.",
          instructions: `Register on the official portal before 17 December 2026, 11:59 PM IST: ${spec.externalUrl}`,
          judgingCriteria: "",
          prizes: [
            { title: "Winner", cashPrize: 25000, goodies: "₹25,000 Cash + Certificate" },
            { title: "First Runner-Up", cashPrize: 10000, goodies: "₹10,000 Cash + Certificate" },
            { title: "Participants", goodies: "Participation Certificates" },
          ],
          faqs: [
            { question: "What are the competition rounds?", answer: spec.roundsAnswer },
            { question: "When does registration close?", answer: "17 December 2026 at 11:59 PM IST." },
          ],
        },
        venue: {
          venueType: "OFFLINE",
          venueLocation: LOCATION,
          address: LOCATION,
          googleMapsLink: `https://maps.google.com/?q=${encodeURIComponent(LOCATION)}`,
        },
        contact: {
          coordinatorName: spec.coordinatorName,
          coordinatorEmail: organizer.email,
          coordinatorPhone: "",
          website: spec.externalUrl,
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
          externalUrl: spec.externalUrl,
        },
        certificates: { autoGenerate: false },
      }),
    });
  }
  process.exit(0);
})();

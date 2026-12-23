// One-off: list Techfest's "ZeroTrust AI" competition under IIT Bombay, with Register sending students to techfest.org.
// Safe to re-run: updates the event in place (by slug) and reuses the uploaded poster.
// Run: npx tsx prisma/addZeroTrustAI.ts /path/to/poster.jpeg
import "dotenv/config";
import { readFileSync } from "fs";
import { randomUUID } from "crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { prisma } from "../src/lib/prisma";

const SLUG = "zerotrust-ai-techfest-iit-bombay";
const ORGANIZER_EMAIL = "iitb.admin@collegeevent.in";
const SOURCE = "https://techfest.org/competitions/zerotrust-ai";
const POSTER = process.argv[2]; // the official competition image, downloaded from techfest.org
// Techfest hasn't announced the competition dates yet; this is Techfest 2026's opening day. Update when announced.
const START = "2026-12-15T10:00:00+05:30";
const TITLE = "ZeroTrust AI: Securing the Agentic Enterprise – Techfest, IIT Bombay";
const LOCATION = "Online submission + Technical Q&A, Techfest, IIT Bombay, Powai, Mumbai";

const DESCRIPTION = `ZeroTrust AI: Securing the Agentic Enterprise is a national AI security competition by Techfest, IIT Bombay, in association with Zscaler (Premium Sponsor).

AI agents now run real enterprise work: paying invoices, editing HR records, changing cloud infrastructure and resolving customer tickets. That opens the door to prompt injection and tool abuse.

Your challenge: build an open-source inline MCP security broker that sits between AI agents and their tools in the Sentinel Sandbox (a simulated company, Acme Global, with 5 agents and 26 mock tools). Your broker must:
- verify agent identities and enforce least-privilege policies
- detect prompt injection and data exfiltration in real time
- decide ALLOW, ALLOW WITH MONITORING, STEP-UP VALIDATION or BLOCK, with a plain-language explanation
- keep a tamper-evident audit trail, while legitimate tasks still get done

How it works
Round 1 (online): build a containerised broker and test it locally against the Sentinel Sandbox. Submit one public Google Drive folder with your Technical Proposal (max 5 pages), architecture diagram, public Git repository (MIT or Apache 2.0) with commit SHA/tag, Bronze Milestone pass proof, a 5–7 minute demo video and a Security Evaluation Report (max 5 pages).
Evaluation and Technical Q&A: organisers run every broker against public and hidden attack suites. Shortlisted teams are questioned by Zscaler security engineers and IIT Bombay faculty.

Who can take part
Any student with a valid institutional ID. Teams of 2 to 4; members can be from different colleges.

No paid AI APIs or GPU needed: replay mode needs no model, and live mode uses the open gemma4:e4b-it-q4_K_M model locally via Ollama (16 GB RAM recommended).

Dates: registration, submission deadline, shortlist and results will be announced on techfest.org.

Registration happens on techfest.org. Use the Register button to go there.`;

const RULES = [
  "Register online at techfest.org; each team gets a unique Team ID.",
  "Solutions must be your own original work, released publicly under MIT or Apache 2.0 by the deadline. Open-source libraries, models and AI-assisted development are allowed if credited, and every member must be able to explain the code.",
  "Do not use real enterprise or personal data, test against external systems, build malware, access hidden attack sets, query the sandbox's runner-only admin interface, or hard-code sandbox IDs or public attack strings into detection rules.",
  "Submissions freeze at the Git commit SHA/tag and Drive folder state at the deadline. Inaccessible links or late changes are not evaluated.",
  "Judges' decisions are final. Ask questions through the Doubts section of the Techfest Competition Portal, not by email.",
].map((r, i) => `${i + 1}. ${r}`).join("\n");

const JUDGING = "Detection Accuracy 25%, Enforcement & False Block Rate 15%, Threat Model & Policy Rigour 15%, Decision Quality & Explainability 10%, Audit Trail Integrity 10%, Architecture & Proposal 10%, Runtime Policy Adaptation 5%, Performance & Scalability 5%, Code Quality 5%. Up to 10% bonus for a SOC Dashboard and one extra feature.";

const FAQS = [
  { question: "What is the Sentinel Sandbox?", answer: "The official open-source starter kit: Acme Global with 5 AI agents, 26 mock MCP tools, 15 benign tasks, 8 public attacks, a broker template and the sentinel check CLI." },
  { question: "What is the Bronze Milestone?", answer: "A mandatory pass/fail gate: your broker passes `sentinel check --suite bronze`, blocking both Bronze attacks, completing the three benign tasks and refusing spoofed identities." },
  { question: "How is the broker run during judging?", answer: "In your Docker container with 4 vCPUs, 8 GB RAM, no GPU, no internet and a 30 s per-call timeout, against public and hidden tasks and attacks." },
  { question: "Who owns the solution?", answer: "Your team keeps full IP ownership; the code is released publicly under MIT or Apache 2.0." },
];

async function uploadPoster(organizerId: string) {
  const bucket = process.env.NEON_STORAGE_BUCKET, endpoint = process.env.AWS_ENDPOINT_URL_S3;
  if (!bucket || !endpoint) throw new Error("NEON_STORAGE_BUCKET / AWS_ENDPOINT_URL_S3 not set");
  const key = `events/${organizerId}/${randomUUID()}.jpeg`; // same layout as /api/upload
  await new S3Client({ forcePathStyle: true }).send(new PutObjectCommand({
    Bucket: bucket, Key: key, Body: readFileSync(POSTER), ContentType: "image/jpeg", CacheControl: "public, max-age=31536000, immutable",
  }));
  return `${endpoint}/${bucket}/${key}`;
}

(async () => {
  const organizer = await prisma.user.findUniqueOrThrow({ where: { email: ORGANIZER_EMAIL }, select: { id: true } });
  const category = await prisma.category.findFirstOrThrow({ where: { name: "AI" }, select: { id: true } });
  const existing = await prisma.event.findUnique({ where: { slug: SLUG }, select: { id: true, images: { where: { isHero: true }, select: { url: true } } } });
  const banner = existing?.images[0]?.url ?? (POSTER ? await uploadPoster(organizer.id) : "");
  if (!banner) throw new Error("Pass the poster path: npx tsx prisma/addZeroTrustAI.ts /path/to/poster.jpeg");

  const details = {
    basic: { tags: ["AI Security", "Zero Trust", "MCP", "Zscaler", "Techfest"], title: TITLE, category: category.id, visibility: "PUBLIC", description: DESCRIPTION },
    media: { banner },
    rules: { faqs: FAQS, prizes: [], eligibility: "Any student with a valid institutional ID. Teams of 2–4; cross-institution teams allowed.", instructions: RULES, judgingCriteria: JUDGING },
    venue: { address: LOCATION, venueType: "HYBRID", venueLocation: LOCATION, googleMapsLink: "" },
    contact: { coordinatorName: "Aryan Tamboli", coordinatorEmail: "aryan@techfest.org", coordinatorPhone: "9702276874" },
    pricing: { fee: 0, isFree: true, payAtVenue: false, ticketingEnabled: false },
    schedule: { end: "", start: new Date(START).toISOString(), timezone: "Asia/Kolkata", registrationCloses: "" },
    registration: { isTeam: true, hideSeats: true, externalUrl: SOURCE, maxTeamSize: 4, minTeamSize: 2, maxRegistrations: 1000 },
  };
  const data = {
    title: TITLE, description: DESCRIPTION, date: new Date(START), location: LOCATION, capacity: 1000,
    status: "PUBLISHED" as const, isClosed: false, eventType: "TEAM", teamMinSize: 2, teamMaxSize: 4, details,
    organizerId: organizer.id, categoryId: category.id,
  };

  const ev = existing
    ? await prisma.event.update({ where: { id: existing.id }, data })
    : await prisma.event.create({ data: { ...data, slug: SLUG, images: { create: { url: banner, isHero: true } } } });
  console.log(existing ? "updated" : "created", ev.slug, ev.id, banner);
  process.exit(0);
})();

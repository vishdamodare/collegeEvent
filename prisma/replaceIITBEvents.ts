// One-off: back up + delete the old IIT Bombay events, then add the real December 2026 ones. Run: npx tsx prisma/replaceIITBEvents.ts
import "dotenv/config";
import { writeFileSync } from "fs";
import { prisma } from "../src/lib/prisma";

const EMAIL = "iitb.admin@collegeevent.in";
const img = (id: string) => `https://images.unsplash.com/photo-${id}?q=80&w=1600&auto=format&fit=crop`;
const IMG = { expo: img("1504384308090-c894fdcc538d"), showcase: img("1552664730-d307ca884978"), hackathon: img("1540575467063-178a50c2df87"), ai: img("1485827404703-89b55fcc595e"), concert: img("1493225457124-a3eb161ffa5f"), code: img("1555066931-4365d14bab8c") };
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const ist = (s: string) => new Date(`${s}:00+05:30`).toISOString();

interface E { title: string; category: string; short: string; description: string; start: string; end: string; closes: string; capacity: number; image: string; tags: string[]; url: string; site: string; free: boolean; fee?: number; closed?: boolean; eligibility?: string; instructions?: string; organizer: string }

const EVENTS: E[] = [
  {
    title: "TPMDC 2026 – International Conference", category: "technical", organizer: "Transportation Systems Engineering Group, Dept. of Civil Engineering",
    short: "Transportation Planning and Implementation Methodologies for Developing Countries. 9–11 Dec.",
    description: `TPMDC 2026 is an international conference on Transportation Planning and Implementation Methodologies for Developing Countries, organised by the Transportation Systems Engineering Group, Department of Civil Engineering, IIT Bombay.

What to expect: keynote sessions, research presentations, transportation infrastructure discussions, and mobility and transport planning.

Student registration fee: ₹8,000 + 18% GST (on-spot student registration: ₹9,500 + GST).
Registration deadline: 4 December 2026.
Accommodation (optional): ₹2,000 + GST, subject to availability.
Author registration is closed.

Register: https://www.civil.iitb.ac.in/tpmdc/registration.php
Schedule: https://www.civil.iitb.ac.in/tpmdc/schedule.php`,
    start: "2026-12-09T09:00", end: "2026-12-11T17:00", closes: "2026-12-04T23:59", capacity: 300, image: IMG.expo, tags: ["Conference", "Transportation", "Civil Engineering"],
    url: "https://www.civil.iitb.ac.in/tpmdc/registration.php", site: "https://www.civil.iitb.ac.in/tpmdc/", free: false, fee: 8000,
    eligibility: "Full-time students must provide a valid student ID.",
  },
  {
    title: "TechConnect 2026", category: "technical", organizer: "Industrial Research and Consultancy Centre (IRCC)",
    short: "Technology exhibition, symposium and undergraduate research conclave. Free entry. 16–18 Dec.",
    description: `TechConnect 2026 is organised by the Industrial Research and Consultancy Centre (IRCC), IIT Bombay. Entry is free.

• Technology Exhibition: research projects, working prototypes, innovations and demonstrations.
• Symposium: technical presentations, research discussions and expert sessions.
• ResCon: undergraduate research conclave and competitions (registration closed).

Register for the dates you wish to attend. A PDF gate pass is expected by 14 December. Bring a government-issued ID and your gate pass. Accommodation and food are not provided.

Visitor registration: https://forms.gle/4ErweNoZcfkg4LXd7
Official website: https://rnd.iitb.ac.in/techconnect/en/`,
    start: "2026-12-16T09:00", end: "2026-12-18T18:00", closes: "2026-12-15T23:59", capacity: 5000, image: IMG.showcase, tags: ["Exhibition", "Research", "Innovation"],
    url: "https://forms.gle/4ErweNoZcfkg4LXd7", site: "https://rnd.iitb.ac.in/techconnect/en/", free: true,
    eligibility: "Open to the public. Government-issued ID and gate pass required.",
  },
  {
    title: "Techfest 2026 – International Summit", category: "startup", organizer: "IIT Bombay Techfest",
    short: "FinTech, industrial technology and emerging tech with industry experts. ₹999. 16–18 Dec.",
    description: `The Techfest 2026 International Summit brings together industry experts and participants across:

• FinTech, banking, payments and investment technology
• Industrial technology and manufacturing
• Infrastructure and emerging technologies
• Industry expert sessions and networking

Registration fee shown: ₹999. Participant benefits advertised: certificate, lunch and networking access. Accommodation is separate, subject to availability. Check the portal for current availability.

Register: https://techfest.org/summit`,
    start: "2026-12-16T09:00", end: "2026-12-18T18:00", closes: "2026-12-16T09:00", capacity: 500, image: IMG.hackathon, tags: ["Techfest", "FinTech", "Summit"],
    url: "https://techfest.org/summit", site: "https://techfest.org/", free: false, fee: 999,
  },
  {
    title: "Techfest 2026 – International AI Conference", category: "ai", organizer: "IIT Bombay Techfest",
    short: "AI in healthcare, finance, robotics, education and startups. ₹999. 16–17 Dec.",
    description: `The International AI Conference at Techfest 2026 covers:

• Artificial Intelligence applications
• AI in healthcare and finance
• AI in robotics and education
• AI startups and entrepreneurship
• The future of AI and emerging technologies

Registration fee shown: ₹999. This is a separate registration from the International Summit.

Register: https://techfest.org/ai-conference`,
    start: "2026-12-16T09:00", end: "2026-12-17T18:00", closes: "2026-12-16T09:00", capacity: 500, image: IMG.ai, tags: ["Techfest", "AI", "Conference"],
    url: "https://techfest.org/ai-conference", site: "https://techfest.org/", free: false, fee: 999,
  },
  {
    title: "Mood Indigo 2026 – Cultural Festival", category: "music", organizer: "Mood Indigo, IIT Bombay students",
    short: "Asia's largest college cultural festival: concerts, dance, competitions. Free day pass. 21–24 Dec.",
    description: `Mood Indigo 2026 is IIT Bombay's cultural festival, run by IIT Bombay students: musical performances and concerts, dance competitions, cultural competitions, creative and artistic activities, pronites and entertainment.

Free day-visitor pass for college students aged 18 or above with a valid college ID. Registration is individual and manually reviewed; if approved you get a personal QR pass. Keep your Aadhaar, college ID and live QR pass ready. Submitting the form does not guarantee entry. The visitor portal currently shows 22–24 December, so check the portal for first-day availability.

Visitor pass: https://my.moodi.org/passes/
Competitions: https://my.moodi.org/
Livewire – Battle of Bands: https://livewire.moodi.org/
SoulStrings – Singer-songwriter competition: https://soulstrings.moodi.org/`,
    start: "2026-12-21T10:00", end: "2026-12-24T23:00", closes: "2026-12-21T10:00", capacity: 5000, image: IMG.concert, tags: ["Mood Indigo", "Cultural Fest", "Concert"],
    url: "https://my.moodi.org/passes/", site: "https://www.moodi.org/", free: true,
    eligibility: "College students aged 18+ with a valid college ID. Entry subject to manual approval.",
  },
  {
    title: "ICQD 2026 – International Conference on Quantum Dynamics", category: "technical", organizer: "Dept. of Chemistry, IIT Bombay and TIFR Mumbai",
    short: "Quantum dynamics research, invited talks and posters. 5–10 Dec. Registration closed.",
    description: `The International Conference on Quantum Dynamics (ICQD 2026) is organised by the IIT Bombay Department of Chemistry and TIFR Mumbai: quantum dynamics research, invited talks, scientific discussions and poster presentations.

• 5–6 December: student-focused pedagogical workshop (invitation-based)
• 7–10 December: main international conference

Registration closed on 10 October 2026.

Website: https://www.chem.iitb.ac.in/icqd/`,
    start: "2026-12-05T09:00", end: "2026-12-10T18:00", closes: "2026-10-10T23:59", capacity: 150, image: IMG.code, tags: ["Conference", "Quantum", "Chemistry"],
    url: "https://www.chem.iitb.ac.in/icqd/", site: "https://www.chem.iitb.ac.in/icqd/", free: true, closed: true,
  },
  {
    title: "Currents of War, Tides of Change: The Second World War in the Indian Ocean", category: "technical", organizer: "IIT Bombay",
    short: "Historical research and discussion on the Second World War in the Indian Ocean. 11–12 Dec.",
    description: `A two-day academic event of historical research and discussion on the Second World War in the Indian Ocean, listed on the IIT Bombay events calendar.

No separate public registration form has been verified. See the official IIT Bombay events calendar for updates: https://www.iitb.ac.in/events`,
    start: "2026-12-11T09:00", end: "2026-12-12T18:00", closes: "2026-12-11T09:00", capacity: 150, image: IMG.expo, tags: ["History", "Seminar"],
    url: "https://www.iitb.ac.in/events", site: "https://www.iitb.ac.in/events", free: true,
  },
];

(async () => {
  const user = await prisma.user.findUniqueOrThrow({ where: { email: EMAIL }, include: { organizerProfile: true } });
  const old = await prisma.event.findMany({ where: { organizerId: user.id }, include: { images: true, registrations: { include: { ticket: true, teamMembers: true } }, tickets: true, savedBy: true } });
  const file = "/Users/vish/College_Event/iitb-old-events-backup-2026-12-02.json";
  writeFileSync(file, JSON.stringify(old, null, 2));
  console.log(`backed up ${old.length} events, ${old.reduce((n, e) => n + e.registrations.length, 0)} registrations -> ${file}`);
  const del = await prisma.event.deleteMany({ where: { organizerId: user.id } });
  console.log("deleted", del.count);

  const cats = Object.fromEntries((await prisma.category.findMany()).map((c) => [c.slug, c.id]));
  const addr = "Indian Institute of Technology Bombay, Powai, Mumbai, Maharashtra 400076";
  for (const e of EVENTS) {
    const slug = slugify(e.title);
    const details = {
      basic: { title: e.title, slug, category: e.category, shortDescription: e.short, description: e.description, tags: e.tags, visibility: "PUBLIC", isFeatured: false },
      schedule: { registrationOpens: new Date().toISOString(), registrationCloses: ist(e.closes), start: ist(e.start), end: ist(e.end), timezone: "Asia/Kolkata" },
      venue: { venueType: "OFFLINE", venueLocation: "IIT Bombay, Powai", address: addr, googleMapsLink: "https://maps.google.com/?q=IIT+Bombay+Powai" },
      registration: { externalUrl: e.url, isTeam: false, minTeamSize: 1, maxTeamSize: 1, maxRegistrations: e.capacity, isWaitingListEnabled: false, requireApproval: false, allowMultiple: false },
      pricing: { isFree: e.free, fee: e.fee ?? 0, couponCodes: [] },
      media: { banner: e.image },
      rules: { eligibility: e.eligibility ?? "", instructions: e.instructions ?? "", judgingCriteria: "", prizes: [], faqs: [] },
      contact: { coordinatorName: e.organizer, coordinatorEmail: EMAIL, coordinatorPhone: "", website: e.site },
      certificates: { autoGenerate: false },
    };
    await prisma.event.create({
      data: { title: e.title, slug, description: e.description, date: new Date(ist(e.start)), location: "IIT Bombay, Powai, Mumbai", capacity: e.capacity, isClosed: !!e.closed, status: "PUBLISHED", eventType: "INDIVIDUAL", teamMinSize: 1, teamMaxSize: 1, details, organizerId: user.id, categoryId: cats[e.category], images: { create: { url: e.image, isHero: true } } },
    });
    console.log("✓", e.title);
  }
  process.exit(0);
})();

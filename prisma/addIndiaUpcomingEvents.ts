// One-off: add upcoming college events across Mumbai, Pune & Bengaluru, skipping any event that already exists.
// Run: npx tsx prisma/addIndiaUpcomingEvents.ts
import "dotenv/config";
import { randomBytes } from "crypto";
import { prisma } from "../src/lib/prisma";
import { auth } from "../src/lib/auth";

const NO_LIMIT = 1_000_000;
const img = (id: string) => `https://images.unsplash.com/photo-${id}?q=80&w=1600&auto=format&fit=crop`;

interface NewEventSeed {
  slug: string;
  title: string;
  college: string;
  organizerEmail: string;
  address: string;
  location: string;
  categorySlug: string;
  start: string;
  end: string;
  registrationCloses?: string;
  team?: [number, number];
  isFree: boolean;
  fee: number;
  externalUrl: string;
  image: string;
  shortDescription: string;
  description: string;
  eligibility: string;
  tags: string[];
  prizes?: { title: string; cashPrize?: number; goodies?: string }[];
}

// Mood Indigo 2026 (mood-indigo-2026-cultural-festival) and Techfest 2026-27 (techfest-2026-international-summit)
// already exist in the database and are intentionally skipped here.
const EVENTS: NewEventSeed[] = [
  {
    slug: "hackcrypt-2-0-trcac",
    title: "HackCrypt 2.0",
    college: "Thakur Ramnarayan College of Arts and Commerce",
    organizerEmail: "trcac@collegeevent.in",
    address: "Dahisar East, Mumbai",
    location: "Thakur Ramnarayan College of Arts and Commerce, Dahisar East, Mumbai",
    categorySlug: "hackathons",
    start: "2027-01-22T09:00:00+05:30",
    end: "2027-01-23T18:00:00+05:30",
    registrationCloses: "2026-12-20T23:59:00+05:30",
    team: [2, 4],
    isFree: false,
    fee: 1000,
    externalUrl: "https://www.devclubtrcac.in/hackcrypt",
    image: "https://br-blue-heart-a1u3s0ac.storage.c-1.ap-southeast-1.aws.neon.tech/college-assets/events/hackcrypt-2-0-banner.png",
    shortDescription: "Hackathon & Cybersecurity challenge at TRCAC, Mumbai. Teams of 2–4, ₹1,000 per team. Deadline: 20 Dec 2026.",
    description: `HackCrypt 2.0 (Second Edition) by DevClub TRCAC at Thakur Ramnarayan College of Arts and Commerce, Dahisar (East), Mumbai.

Dates: 22–23 January 2027
Categories: Hackathon, Cybersecurity, Technology
Team size: 2–4 students
Fee: ₹1,000 per team
Registration deadline: 20 December 2026

Register on the official portal: https://www.devclubtrcac.in/hackcrypt`,
    eligibility: "College students in teams of 2–4. Registration deadline: 20 December 2026.",
    tags: ["Hackathon", "Cybersecurity", "Technology", "Mumbai"],
  },
  {
    slug: "tcet-e-summit-27",
    title: "TCET E-Summit '27",
    college: "Thakur College of Engineering and Technology",
    organizerEmail: "tcet@collegeevent.in",
    address: "Mumbai, Maharashtra",
    location: "Thakur College of Engineering and Technology, Mumbai",
    categorySlug: "startup",
    start: "2027-01-21T09:00:00+05:30",
    end: "2027-01-22T18:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl: "https://www.tcetesummit27.in/",
    image: img("1552664730-d307ca884978"),
    shortDescription: "Startup pitching, internship fair, startup expo & business competitions at TCET, Mumbai. 21–22 Jan 2027.",
    description: `TCET E-Summit '27 at Thakur College of Engineering and Technology, Mumbai.

Dates: 21–22 January 2027
Categories: Entrepreneurship, Startups, Pitching, Networking

Includes startup pitching, internship fair, startup expo, and business competitions.

Register on the official portal: https://www.tcetesummit27.in/`,
    eligibility: "Open to college students and aspiring entrepreneurs. Check tcetesummit27.in for event-specific rules.",
    tags: ["Entrepreneurship", "Startups", "Pitching", "Networking", "Mumbai"],
  },
  {
    slug: "siif-2027-kj-somaiya",
    title: "SIIF 2027 – Somaiya Innovation and Impact Festival",
    college: "K. J. Somaiya School of Engineering",
    organizerEmail: "kjsse@collegeevent.in",
    address: "Mumbai, Maharashtra",
    location: "K. J. Somaiya School of Engineering, Somaiya Vidyavihar University, Mumbai",
    categorySlug: "ai",
    start: "2027-01-22T09:00:00+05:30",
    end: "2027-01-23T18:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl: "https://siif.co.in/",
    image: img("1485827404703-89b55fcc595e"),
    shortDescription: "Somaiya Innovation and Impact Festival across AI, innovation, entrepreneurship & robotics. 22–23 Jan 2027.",
    description: `SIIF 2027 (Somaiya Innovation and Impact Festival) at K. J. Somaiya School of Engineering, Somaiya Vidyavihar University, Mumbai.

Dates: 22–23 January 2027
Categories: Innovation, AI, Entrepreneurship, Robotics

Multiple competitions with separate registration links. Some applications are open.

Explore competitions & register: https://siif.co.in/`,
    eligibility: "Open to college students. Check individual competition tracks on siif.co.in for team sizes and eligibility.",
    tags: ["Innovation", "AI", "Entrepreneurship", "Robotics", "Mumbai"],
  },
  {
    slug: "innerve-11-ait-pune",
    title: "Innerve 11.0",
    college: "Army Institute of Technology",
    organizerEmail: "aitpune@collegeevent.in",
    address: "Pune, Maharashtra",
    location: "Army Institute of Technology, Pune",
    categorySlug: "hackathons",
    start: "2027-01-29T09:00:00+05:30",
    end: "2027-01-30T18:00:00+05:30",
    registrationCloses: "2026-12-30T23:59:00+05:30",
    team: [2, 4],
    isFree: true,
    fee: 0,
    externalUrl: "https://innerve-11.devfolio.co/overview",
    image: img("1504384308090-c894fdcc538d"),
    shortDescription: "Free hackathon at AIT Pune across AI, FinTech, Cybersecurity & Robotics. ₹12 lakh+ prize pool. Deadline: 30 Dec.",
    description: `Innerve 11.0 at Army Institute of Technology, Pune.

Dates: 29–30 January 2027
Categories: Hackathon, AI, FinTech, Cybersecurity, Robotics
Entry: Free registration
Team size: 2–4 undergraduate students
Advertised prize pool: ₹12 lakh+
Registration deadline: 30 December 2026

Register on Devfolio: https://innerve-11.devfolio.co/overview`,
    eligibility: "Undergraduate students in teams of 2–4. Registration deadline: 30 December 2026.",
    tags: ["Hackathon", "AI", "FinTech", "Cybersecurity", "Robotics", "Pune"],
    prizes: [{ title: "Total Prize Pool", cashPrize: 1200000, goodies: "₹12 lakh+ advertised prize pool" }],
  },
  {
    slug: "buildxhack-techfest-27-indira-pune",
    title: "BuildxHack TechFest '27",
    college: "Indira University / Indira College of Commerce and Science",
    organizerEmail: "indira@collegeevent.in",
    address: "Pune, Maharashtra",
    location: "Indira University / Indira College of Commerce and Science, Pune",
    categorySlug: "hackathons",
    start: "2027-01-27T09:00:00+05:30",
    end: "2027-01-30T18:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl: "https://bxh27.veritabox.com/",
    image: img("1540575467063-178a50c2df87"),
    shortDescription: "Six competitions across Hackathon, Robotics, AI/ML & Cybersecurity in Pune. ₹6 lakh prize pool. 27–30 Jan 2027.",
    description: `BuildxHack TechFest '27 at Indira University / Indira College of Commerce and Science, Pune.

Dates: 27–30 January 2027
Categories: Hackathon, Robotics, AI/ML, Cybersecurity

Features six advertised competitions and a ₹6 lakh prize pool. Organiser portal requires independent college verification.

Register on the official portal: https://bxh27.veritabox.com/`,
    eligibility: "College students. Organiser portal requires independent college verification.",
    tags: ["Hackathon", "Robotics", "AI/ML", "Cybersecurity", "Pune"],
    prizes: [{ title: "Total Prize Pool", cashPrize: 600000, goodies: "Six competitions · ₹6 lakh prize pool" }],
  },
  {
    slug: "persona-fest-27-mit-adt-pune",
    title: "Persona Fest '27",
    college: "MIT Art, Design and Technology University",
    organizerEmail: "mitadt@collegeevent.in",
    address: "Pune, Maharashtra",
    location: "MIT Art, Design and Technology University, Pune",
    categorySlug: "cultural",
    start: "2027-02-17T09:00:00+05:30",
    end: "2027-02-20T18:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl: "https://studentleadership.mituniversity.edu.in/events/persona-fest27-call-for-student-hosts",
    image: img("1492684223066-81342ee5ff30"),
    shortDescription: "Cultural, management, film, theatre & creative fest at MIT-ADT University, Pune (17–20 Feb 2027). External registration awaited.",
    description: `Persona Fest '27 at MIT Art, Design and Technology University, Pune.

Dates: 17–20 February 2027
Categories: Cultural, Management, Film, Theatre, Creative

Note: Festival dates have been announced. Current registration on the official page is for internal student hosts; external participant registration is awaited.

Official page: https://studentleadership.mituniversity.edu.in/events/persona-fest27-call-for-student-hosts`,
    eligibility: "Current call is for internal student hosts; external participant registration is awaited.",
    tags: ["Cultural", "Management", "Film", "Theatre", "Creative", "Pune"],
  },
  {
    slug: "enchainer-2k27-gibs-bengaluru",
    title: "ENCHAINER 2K27 – The Squid Games",
    college: "GIBS Business School",
    organizerEmail: "gibs@collegeevent.in",
    address: "Bengaluru, Karnataka",
    location: "GIBS Business School, Bengaluru",
    categorySlug: "startup",
    start: "2027-01-12T09:00:00+05:30",
    end: "2027-01-12T18:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl: "https://gibsly.in/Ench27",
    image: img("1511578314322-379afb476865"),
    shortDescription: "Free fest at GIBS Business School, Bengaluru with 10 competitions & up to ₹1 lakh in cash prizes. 12 Jan 2027.",
    description: `ENCHAINER 2K27 – The Squid Games at GIBS Business School, Bengaluru.

Date: 12 January 2027
Categories: Management, Finance, Marketing, HR, Cultural
Entry: Free registration

Features ten competitions across management and culture with up to ₹1 lakh in cash prizes. One competition per student.

Register on the official form: https://gibsly.in/Ench27`,
    eligibility: "Open to college students. One competition per student.",
    tags: ["Management", "Finance", "Marketing", "HR", "Cultural", "Bengaluru"],
    prizes: [{ title: "Cash Prizes", cashPrize: 100000, goodies: "Up to ₹1 lakh across 10 competitions" }],
  },
];

async function ensureCollegeOrganizer(college: string, email: string, address: string, website: string) {
  await prisma.college.upsert({ where: { name: college }, update: {}, create: { name: college } });

  if (!(await prisma.user.findUnique({ where: { email } }))) {
    await auth.api.signUpEmail({
      body: { email, password: randomBytes(16).toString("hex"), name: college },
    });
  }

  return prisma.user.update({
    where: { email },
    data: {
      role: "ORGANIZER",
      emailVerified: true,
      organizerProfile: {
        upsert: {
          create: {
            college,
            department: "Student Council",
            position: "Fest Committee",
            address,
            website,
            verificationStatus: "APPROVED",
            approvedAt: new Date(),
          },
          update: {
            college,
            address,
            website,
            verificationStatus: "APPROVED",
          },
        },
      },
    },
    select: { id: true, email: true },
  });
}

(async () => {
  const cats = Object.fromEntries((await prisma.category.findMany()).map((c) => [c.slug, c.id]));

  for (const ev of EVENTS) {
    const existing = await prisma.event.findFirst({
      where: { OR: [{ slug: ev.slug }, { title: { equals: ev.title, mode: "insensitive" } }] },
      select: { id: true, slug: true },
    });
    if (existing) {
      console.log("skipped (exists):", existing.slug);
      continue;
    }

    const categoryId = cats[ev.categorySlug];
    if (!categoryId) throw new Error(`Missing category: ${ev.categorySlug}`);
    const organizer = await ensureCollegeOrganizer(ev.college, ev.organizerEmail, ev.address, ev.externalUrl);
    const [minTeam, maxTeam] = ev.team ?? [1, 1];
    const isTeam = maxTeam > 1;

    const details = {
      basic: {
        title: ev.title,
        slug: ev.slug,
        category: categoryId,
        shortDescription: ev.shortDescription,
        description: ev.description,
        tags: ev.tags,
        visibility: "PUBLIC",
        isFeatured: false,
      },
      media: { banner: ev.image },
      rules: {
        eligibility: ev.eligibility,
        instructions: `Register on the official portal: ${ev.externalUrl}`,
        judgingCriteria: "",
        prizes: ev.prizes ?? [],
        faqs: [],
      },
      venue: {
        venueType: "OFFLINE",
        venueLocation: ev.location,
        address: ev.location,
        googleMapsLink: `https://maps.google.com/?q=${encodeURIComponent(ev.location)}`,
      },
      contact: {
        coordinatorName: ev.college,
        coordinatorEmail: organizer.email,
        coordinatorPhone: "",
        website: ev.externalUrl,
      },
      pricing: { fee: ev.fee, isFree: ev.isFree, payAtVenue: false, ticketingEnabled: false },
      schedule: {
        registrationOpens: new Date().toISOString(),
        registrationCloses: ev.registrationCloses ? new Date(ev.registrationCloses).toISOString() : "",
        start: new Date(ev.start).toISOString(),
        end: new Date(ev.end).toISOString(),
        timezone: "Asia/Kolkata",
      },
      registration: {
        isTeam,
        minTeamSize: minTeam,
        maxTeamSize: maxTeam,
        maxRegistrations: NO_LIMIT,
        hideSeats: true,
        externalUrl: ev.externalUrl,
      },
      certificates: { autoGenerate: false },
    };

    const created = await prisma.event.create({
      data: {
        slug: ev.slug,
        title: ev.title,
        description: ev.description,
        date: new Date(ev.start),
        location: ev.location,
        capacity: NO_LIMIT,
        status: "PUBLISHED",
        isClosed: false,
        eventType: isTeam ? "TEAM" : "INDIVIDUAL",
        teamMinSize: minTeam,
        teamMaxSize: maxTeam,
        details,
        organizerId: organizer.id,
        categoryId,
        images: { create: { url: ev.image, isHero: true } },
      },
      select: { id: true, slug: true },
    });
    console.log("created:", created.slug, created.id);
  }

  process.exit(0);
})();

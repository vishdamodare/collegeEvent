// Idempotent seed/upsert for OpenVerse '26 (CampusCode), Masterplan'27 (IIM Ahmedabad),
// and Tech Eximius 3.0 (Tech Circle).
// Run: npx tsx prisma/addOpenverseMasterplanEximius.ts
import "dotenv/config";
import { randomBytes } from "crypto";
import { prisma } from "../src/lib/prisma";
import { auth } from "../src/lib/auth";
import { NO_LIMIT, upsertBannerEvent } from "./seedBanner";

const ARTIFACT_DIR = "/Users/vish/.gemini/antigravity-cli/brain/97b503c1-515d-4c8d-b911-1428cc3ceef5";

interface OrgSpec {
  college: string;
  email: string;
  department: string;
  position: string;
  address: string;
  website: string;
  description: string;
}

const ORGANIZERS: Record<"campuscode" | "iima" | "techcircle", OrgSpec> = {
  campuscode: {
    college: "CampusCode",
    email: "campuscode@collegeevent.in",
    department: "Developer Community",
    position: "Hackathon Team",
    address: "Online, India",
    website: "https://unstop.com/hackathons/openverse-26-campus-code-1821473",
    description:
      "CampusCode — developer community organising national online hackathons and open-innovation challenges for students across India.",
  },
  iima: {
    college: "Indian Institute of Management (IIM), Ahmedabad",
    email: "iimahmedabad@collegeevent.in",
    department: "EntreVC – Entrepreneurship Society",
    position: "Masterplan'27 Committee",
    address: "Vastrapur, Ahmedabad, Gujarat – 380015",
    website: "https://www.iima.ac.in",
    description:
      "EntreVC, the Entrepreneurship Society of Indian Institute of Management (IIM), Ahmedabad — hosting Masterplan'27, a national-level business plan competition.",
  },
  techcircle: {
    college: "Tech Circle",
    email: "techcircle@collegeevent.in",
    department: "Hackathon Organizing Committee",
    position: "Program Team",
    address: "Delhi, India",
    website: "https://unstop.com/hackathons/tech-eximius-30-tech-circle-1829321",
    description:
      "Tech Circle — technology community bringing together student developers, designers and innovators across India for national hackathons.",
  },
};

async function ensureOrganizer(spec: OrgSpec) {
  await prisma.college.upsert({ where: { name: spec.college }, update: {}, create: { name: spec.college } });

  if (!(await prisma.user.findUnique({ where: { email: spec.email } }))) {
    await auth.api.signUpEmail({
      body: { email: spec.email, password: randomBytes(16).toString("hex"), name: spec.college },
    });
  }

  return prisma.user.update({
    where: { email: spec.email },
    data: {
      role: "ORGANIZER",
      emailVerified: true,
      organizerProfile: {
        upsert: {
          create: {
            college: spec.college,
            department: spec.department,
            position: spec.position,
            address: spec.address,
            website: spec.website,
            description: spec.description,
            verificationStatus: "APPROVED",
            approvedAt: new Date(),
          },
          update: {
            college: spec.college,
            department: spec.department,
            address: spec.address,
            website: spec.website,
            description: spec.description,
            verificationStatus: "APPROVED",
          },
        },
      },
    },
    select: { id: true, email: true },
  });
}

(async () => {
  const categories = await prisma.category.findMany({ select: { id: true, slug: true } });
  const catId = (slug: string) => {
    const found = categories.find((c) => c.slug === slug);
    if (!found) throw new Error(`Missing category: ${slug}`);
    return found.id;
  };

  const [campusCodeOrg, iimaOrg, techCircleOrg] = await Promise.all([
    ensureOrganizer(ORGANIZERS.campuscode),
    ensureOrganizer(ORGANIZERS.iima),
    ensureOrganizer(ORGANIZERS.techcircle),
  ]);

  // 1. OpenVerse '26 – National Online Hackathon | CampusCode
  {
    const slug = "openverse-26-national-online-hackathon-campuscode";
    const title = "OpenVerse '26 – National Online Hackathon | CampusCode";
    const externalUrl = "https://unstop.com/hackathons/openverse-26-campus-code-1821473";
    const location = "Online · CampusCode";

    await upsertBannerEvent({
      slug,
      title,
      description: `Have an innovative idea and the skills to turn it into reality? Organised by CampusCode, OpenVerse '26 is a national-level open-innovation hackathon where participants identify real-world problems and build technology-driven solutions using their preferred stack.

Event Details:
• Organiser: CampusCode
• Team Size: 1–4 members (solo participation & inter-college teams allowed)
• Registration Fee: Free
• Competition Mode: Completely Online
• Eligibility: Undergraduate, Postgraduate, Engineering, Management, Arts, Commerce, Science, Law and Medical students.

Competition Domains (Open Innovation):
• Artificial Intelligence & Machine Learning
• Web & Mobile Applications
• Healthcare & Education
• Automation & AI Agents
• FinTech & Sustainability
• APIs, Desktop Applications & more

Competition Format:
• Round 1 – Idea Submission (24–26 Dec 2026): Submit problem statement and proposed solution via the CampusCode portal.
• Round 2 – PPT / Prototype (27–29 Dec 2026): Shortlisted teams submit their presentation deck or working prototype.
• Round 3 – Final Demo (30 Dec 2026 – 1 Jan 2027): Submit GitHub repository, live demo link and a short demonstration video.
• Winner Announcement: 2 January 2027

Important Information:
• Registration Deadline: 24 December 2026
• All rounds and submissions are conducted through the CampusCode portal; only shortlisted teams advance.
• Participants must join the official WhatsApp group for announcements and updates.
• 250 participants can receive 1-month n8n Cloud Pro licences; up to 10 winners can receive 1-year Scrimba Pro subscriptions.`,
      date: new Date("2026-12-24T09:00:00+05:30"),
      location,
      eventType: "TEAM",
      teamMinSize: 1,
      teamMaxSize: 4,
      organizerId: campusCodeOrg.id,
      categoryId: catId("hackathons"),
      posterFile: `${ARTIFACT_DIR}/openverse_26_banner_1797608473333.jpg`,
      replaceBanner: true,
      buildDetails: (imageUrl) => ({
        basic: {
          title,
          slug,
          category: catId("hackathons"),
          shortDescription:
            "National-level online open-innovation hackathon by CampusCode. Teams of 1–4, free entry, ₹5,000 + Unstop Goodies + .xyz Domains + n8n & Scrimba Pro perks. Deadline: 24 Dec 2026.",
          description: "",
          tags: ["Hackathon", "Open Innovation", "Online", "AI", "CampusCode"],
          visibility: "PUBLIC",
          isFeatured: false,
        },
        media: { banner: imageUrl },
        rules: {
          eligibility:
            "Undergraduate, Postgraduate, Engineering, Management, Arts, Commerce, Science, Law and Medical students. Solo participation (1) and inter-college teams (1–4 members) are allowed.",
          instructions: `Register free before 24 December 2026 on Unstop: ${externalUrl}. All rounds are conducted via the CampusCode portal; participants must join the official WhatsApp group for updates.`,
          prizes: [
            { title: "Winner", cashPrize: 5000, goodies: "₹5,000 + Unstop Goodies + 1-year .xyz Domain" },
            { title: "2nd & 3rd Place", goodies: "Unstop Goodies + 1-year .xyz Domain" },
            { title: "Top 10 Teams", goodies: "1-year .xyz Domain (+ 1-year Scrimba Pro for up to 10 winners)" },
            { title: "Top 20 & All Participants", goodies: "Appreciation / Participation Certificate + 1-month n8n Cloud Pro (250 participants)" },
          ],
          faqs: [
            {
              question: "What are the round dates?",
              answer:
                "Registration closes 24 Dec 2026. Round 1 (Idea Submission): 24–26 Dec 2026. Round 2 (PPT / Prototype): 27–29 Dec 2026. Round 3 (Final Demo): 30 Dec 2026 – 1 Jan 2027. Winner Announcement: 2 Jan 2027.",
            },
            {
              question: "Can I participate solo or in an inter-college team?",
              answer: "Yes, teams of 1–4 members are allowed, including solo participants and inter-college teams.",
            },
          ],
        },
        venue: {
          venueType: "ONLINE",
          venueLocation: location,
          address: "Online (CampusCode Portal)",
          platform: "CampusCode Portal & Unstop",
        },
        contact: {
          coordinatorName: "CampusCode Team",
          coordinatorEmail: campusCodeOrg.email,
          coordinatorPhone: "",
          website: externalUrl,
        },
        pricing: { fee: 0, isFree: true, payAtVenue: false, ticketingEnabled: false },
        schedule: {
          registrationOpens: new Date("2026-12-01T00:00:00+05:30").toISOString(),
          registrationCloses: new Date("2026-12-24T23:59:00+05:30").toISOString(),
          start: new Date("2026-12-24T09:00:00+05:30").toISOString(),
          end: new Date("2027-01-02T20:00:00+05:30").toISOString(),
          timezone: "Asia/Kolkata",
        },
        registration: {
          isTeam: true,
          minTeamSize: 1,
          maxTeamSize: 4,
          maxRegistrations: NO_LIMIT,
          hideSeats: true,
          externalUrl,
        },
        certificates: { autoGenerate: false },
      }),
    });
  }

  // 2. Masterplan'27 – Business Plan Competition | IIM Ahmedabad
  {
    const slug = "masterplan-27-business-plan-competition-iim-ahmedabad";
    const title = "Masterplan'27 – Business Plan Competition | IIM Ahmedabad";
    const externalUrl =
      "https://unstop.com/competitions/masterplan27-business-plan-competition-iim-ahmedabad-1844885";
    const location = "IIM Ahmedabad, Gujarat (Hybrid)";

    await upsertBannerEvent({
      slug,
      title,
      description: `Have an innovative business idea or a startup concept? Organised by EntreVC, the Entrepreneurship Society of Indian Institute of Management (IIM), Ahmedabad, Masterplan'27 is a national-level business plan competition encouraging students to turn innovative ideas into viable business ventures.

Event Details:
• Organiser: EntreVC – Entrepreneurship Society, IIM Ahmedabad
• Team Size: 1–3 members (only one entry per team)
• Registration Fee: Free
• Competition Mode: Online submissions followed by an offline finale at IIM Ahmedabad
• Eligibility: Undergraduate, Postgraduate, Engineering, Management, Arts, Commerce, Science, Law and Medical students.

Competition Format:
• Round 1 – Idea Submission (by 23 Dec 2026): Submit a business idea document (up to 3 pages PDF) covering problem, solution, revenue model, market entry strategy and potential traction.
• Round 2 – Pitch Video (29 Dec 2026): Shortlisted teams submit a pitch video of up to 2 minutes explaining their business idea.
• Round 3 – Grand Finale (10 Jan 2027): Top 12 teams present their business plans in person before a jury at IIM Ahmedabad.

Important Dates:
• Registration & Idea Submission Deadline: 23 December 2026
• Round 1 Results: 25 December 2026
• Pitch Video Submission: 29 December 2026
• Round 2 Results: 31 December 2026
• Grand Finale: 10 January 2027 (IIM Ahmedabad, Gujarat)

Important Guidelines:
• Teams of 1–3 members; only one entry is allowed per team.
• A registered company or working product is not mandatory, though an MVP or early traction can earn additional credit.
• Finalist teams must present in person at IIM Ahmedabad.`,
      date: new Date("2026-12-23T09:00:00+05:30"),
      location,
      eventType: "TEAM",
      teamMinSize: 1,
      teamMaxSize: 3,
      organizerId: iimaOrg.id,
      categoryId: catId("startup"),
      posterFile: `${ARTIFACT_DIR}/masterplan_27_banner_1797608473333.jpg`,
      replaceBanner: true,
      buildDetails: (imageUrl) => ({
        basic: {
          title,
          slug,
          category: catId("startup"),
          shortDescription:
            "National business plan competition by EntreVC, IIM Ahmedabad. ₹1,00,000 prize pool (Winner ₹50,000, 1st Runner-up ₹30,000, 2nd Runner-up ₹20,000), teams of 1–3, free entry. Deadline: 23 Dec 2026.",
          description: "",
          tags: ["Business Plan", "Startup", "Pitch", "EntreVC", "IIM Ahmedabad", "Gujarat"],
          visibility: "PUBLIC",
          isFeatured: false,
        },
        media: { banner: imageUrl },
        rules: {
          eligibility:
            "Undergraduate, Postgraduate, Engineering, Management, Arts, Commerce, Science, Law and Medical students. Teams of 1–3 members (one entry per team).",
          requirements:
            "Round 1: Business idea document up to 3 pages (PDF). Round 2: Pitch video up to 2 minutes. Registered company/working product is not mandatory (MVP/early traction earns additional credit).",
          instructions: `Submit your Round 1 idea document and register free before 23 December 2026 on Unstop: ${externalUrl}. Top 12 finalists must present in person at IIM Ahmedabad.`,
          prizes: [
            { title: "Winner", cashPrize: 50000, goodies: "₹50,000 + Certificate" },
            { title: "First Runner-up", cashPrize: 30000, goodies: "₹30,000 + Certificate" },
            { title: "Second Runner-up", cashPrize: 20000, goodies: "₹20,000 + Certificate" },
          ],
          faqs: [
            {
              question: "What is the timeline for Masterplan'27?",
              answer:
                "Registration & Round 1 Idea Submission Deadline: 23 Dec 2026. Round 1 Results: 25 Dec 2026. Pitch Video Submission: 29 Dec 2026. Round 2 Results: 31 Dec 2026. Grand Finale (Top 12 teams): 10 Jan 2027 at IIM Ahmedabad, Gujarat.",
            },
            {
              question: "Do we need a registered startup or MVP?",
              answer:
                "No, a registered company or working product is not mandatory, though an MVP or early traction can earn additional credit.",
            },
          ],
        },
        venue: {
          venueType: "HYBRID",
          venueLocation: location,
          address: "Indian Institute of Management (IIM), Vastrapur, Ahmedabad, Gujarat – 380015",
          googleMapsLink: `https://maps.google.com/?q=${encodeURIComponent("IIM Ahmedabad, Gujarat")}`,
          platform: "Unstop (Rounds 1 & 2) + IIM Ahmedabad Campus (Grand Finale)",
        },
        contact: {
          coordinatorName: "EntreVC – Entrepreneurship Society, IIM Ahmedabad",
          coordinatorEmail: iimaOrg.email,
          coordinatorPhone: "",
          website: externalUrl,
        },
        pricing: { fee: 0, isFree: true, payAtVenue: false, ticketingEnabled: false },
        schedule: {
          registrationOpens: new Date("2026-12-01T00:00:00+05:30").toISOString(),
          registrationCloses: new Date("2026-12-23T23:59:00+05:30").toISOString(),
          start: new Date("2026-12-23T09:00:00+05:30").toISOString(),
          end: new Date("2027-01-10T18:00:00+05:30").toISOString(),
          timezone: "Asia/Kolkata",
        },
        registration: {
          isTeam: true,
          minTeamSize: 1,
          maxTeamSize: 3,
          maxRegistrations: NO_LIMIT,
          hideSeats: true,
          externalUrl,
        },
        certificates: { autoGenerate: false },
      }),
    });
  }

  // 3. Tech Eximius 3.0 – National Hackathon | Tech Circle
  {
    const slug = "tech-eximius-3-0-national-hackathon-tech-circle";
    const title = "Tech Eximius 3.0 – National Hackathon | Tech Circle";
    const externalUrl = "https://unstop.com/hackathons/tech-eximius-30-tech-circle-1829321";
    const location = "Delhi (Hybrid · Online + Offline Finale)";

    await upsertBannerEvent({
      slug,
      title,
      description: `An exciting opportunity for students, developers and tech enthusiasts to showcase their technical skills, creativity and problem-solving abilities! Organised by Tech Circle, Tech Eximius 3.0 is a national-level hackathon bringing together innovators from across India to develop technology-driven solutions to real-world problems.

Event Details:
• Organiser: Tech Circle
• Team Size: 2–4 members (solo participation not allowed; cross-college & cross-domain teams permitted)
• Registration Fee: Free
• Competition Mode: Online submissions followed by an 8-hour offline finale in Delhi
• Eligibility: Open to students, developers, designers and tech enthusiasts across India.

Hackathon Domains:
• Artificial Intelligence & Machine Learning
• Healthcare & MedTech
• FinTech & Sustainability
• Women Safety & Social Impact
• Blockchain & Web3
• IoT & Smart Systems
• Open Innovation

Competition Format:
• Round 1 – Mandatory Task (by 25 Dec 2026): Register on the designated platform and submit proof of successful registration (mandatory for every participant individually).
• Round 2 – PPT & Project Submission (by 24 Jan 2027): Submit a maximum 6-slide presentation along with GitHub repository, working prototype and demo video.
• Round 3 – Final Evaluation (3 Feb 2027): Shortlisted teams participate in an 8-hour offline finale in Delhi before the judges.

Important Guidelines:
• Teams must consist of 2–4 members; all projects and submissions must be original.
• Completing the Round 1 mandatory task is compulsory for every participant individually.
• Exciting prizes, certificates, mentorship and recognition for outstanding projects.`,
      date: new Date("2026-12-25T09:00:00+05:30"),
      location,
      eventType: "TEAM",
      teamMinSize: 2,
      teamMaxSize: 4,
      organizerId: techCircleOrg.id,
      categoryId: catId("hackathons"),
      posterFile: `${ARTIFACT_DIR}/tech_eximius_banner_1797608474250.jpg`,
      replaceBanner: true,
      buildDetails: (imageUrl) => ({
        basic: {
          title,
          slug,
          category: catId("hackathons"),
          shortDescription:
            "National hackathon by Tech Circle across AI/ML, FinTech, Web3, IoT & MedTech. Teams of 2–4, free entry, 8-hour offline finale in Delhi on 3 Feb 2027. Task deadline: 25 Dec 2026.",
          description: "",
          tags: ["Hackathon", "AI", "Web3", "IoT", "Tech Circle", "Delhi"],
          visibility: "PUBLIC",
          isFeatured: false,
        },
        media: { banner: imageUrl },
        rules: {
          eligibility:
            "Open to students, developers, designers and tech enthusiasts across India. Teams of 2–4 members (solo not allowed; cross-college and cross-domain teams permitted).",
          requirements:
            "Round 2: Maximum 6-slide presentation, GitHub repository, working prototype and demo video.",
          instructions: `Register free and complete the Round 1 mandatory task individually before 25 December 2026 on Unstop: ${externalUrl}.`,
          codeOfConduct: "All projects and submissions must be original.",
          prizes: [
            {
              title: "Outstanding Projects",
              goodies: "Exciting prizes, certificates, mentorship and recognition (details on organiser page)",
            },
          ],
          faqs: [
            {
              question: "What are the key deadlines and finale details?",
              answer:
                "Mandatory Task Deadline: 25 Dec 2026. Project Submission Deadline: 24 Jan 2027. Offline Finale (8-hour evaluation): 3 Feb 2027 in Delhi (exact venue to be announced).",
            },
            {
              question: "Can we form cross-college teams or join solo?",
              answer:
                "Teams must have 2–4 members (solo participation is not allowed). Cross-college and cross-domain teams are permitted.",
            },
          ],
        },
        venue: {
          venueType: "HYBRID",
          venueLocation: location,
          address: "Delhi (exact offline finale venue to be announced)",
          googleMapsLink: `https://maps.google.com/?q=${encodeURIComponent("Delhi, India")}`,
          platform: "Unstop (Online Rounds) + Delhi (8-Hour Offline Finale)",
        },
        contact: {
          coordinatorName: "Tech Circle Organizing Team",
          coordinatorEmail: techCircleOrg.email,
          coordinatorPhone: "",
          website: externalUrl,
        },
        pricing: { fee: 0, isFree: true, payAtVenue: false, ticketingEnabled: false },
        schedule: {
          registrationOpens: new Date("2026-12-01T00:00:00+05:30").toISOString(),
          registrationCloses: new Date("2026-12-25T23:59:00+05:30").toISOString(),
          start: new Date("2026-12-25T09:00:00+05:30").toISOString(),
          end: new Date("2027-02-03T20:00:00+05:30").toISOString(),
          timezone: "Asia/Kolkata",
        },
        registration: {
          isTeam: true,
          minTeamSize: 2,
          maxTeamSize: 4,
          maxRegistrations: NO_LIMIT,
          hideSeats: true,
          externalUrl,
        },
        certificates: { autoGenerate: false },
      }),
    });
  }

  process.exit(0);
})();

// Idempotent seed/upsert for:
// 1. CHAIANDCODE HACKATHON | Agentic AI & Full Stack Development (HackWithPune)
// 2. CODERRR HACKATHON 001 | ₹30,000 CASH PRIZE POOL (VIIT, Pune)
// 3. SHAASTRA INTURN 2027 | Research & Internship Opportunity at IIT Madras
// 4. CADDATHON | Inter-College National Hackathon (CADD Centre Sriperumbudur)
//
// Run: npx tsx prisma/addChaiAndCodeCoderrrShaastraCaddathon.ts
import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { ensureSeedOrganizer, upsertBannerEvent } from "./seedBanner";

const ARTIFACT_DIR = "/Users/vish/.gemini/antigravity-cli/brain/d6d95bbf-6202-4187-bb64-52ae032f5446";

(async () => {
  const categories = await prisma.category.findMany({ select: { id: true, slug: true } });
  const hackathonCat = categories.find((c) => c.slug === "hackathons");
  const technicalCat = categories.find((c) => c.slug === "technical") ?? hackathonCat;
  if (!hackathonCat || !technicalCat) throw new Error("Missing 'hackathons' or 'technical' category");

  const [hackWithPuneId, viitPuneId, shaastraIitmId, caddCentreId] = await Promise.all([
    ensureSeedOrganizer({
      email: "hackwithpune@collegeevent.in",
      name: "HackWithPune",
      college: "HackWithPune",
      department: "Hackathon Organizing Committee",
      position: "Organizers",
      address: "Pune, Maharashtra (Online)",
      website: "https://unstop.com/hackathons/chaiandcode-hackathon-hackwithpune-1849847",
    }),
    ensureSeedOrganizer({
      email: "viitpune@collegeevent.in",
      name: "VIIT Pune Coderrr Team",
      college: "Vishwakarma Institute of Information Technology (VIIT), Pune",
      department: "Student Developer Community",
      position: "Hackathon Organizers",
      address: "Kondhwa, Pune, Maharashtra (Online)",
      website: "https://www.coderrr.xyz",
    }),
    ensureSeedOrganizer({
      email: "shaastra.inturn@collegeevent.in",
      name: "Shaastra, IIT Madras",
      college: "Indian Institute of Technology (IIT) Madras",
      department: "Shaastra Technical Festival",
      position: "Shaastra InTurn Organizing Team",
      address: "IIT Madras, Chennai, Tamil Nadu",
      website: "https://unstop.com/quiz/shaastra-inturn-2027-indian-institute-of-technology-iit-chennai-1774878",
    }),
    ensureSeedOrganizer({
      email: "caddcentre.sriperumbudur@collegeevent.in",
      name: "CADD Centre Sriperumbudur",
      college: "CADD Centre Sriperumbudur",
      department: "Technical Competitions",
      position: "CADDATHON Organizing Committee",
      address: "CADD Centre, Sriperumbudur, Chennai, Tamil Nadu",
      website: "https://unstop.com/hackathons/caddathon-cadd-centre-sriperumbudur-1866812",
    }),
  ]);

  // 1. CHAIANDCODE HACKATHON | Agentic AI & Full Stack Development
  {
    const slug = "chaiandcode-hackathon-agentic-ai-full-stack-development";
    const title = "CHAIANDCODE HACKATHON | Agentic AI & Full Stack Development";
    const externalUrl = "https://unstop.com/hackathons/chaiandcode-hackathon-hackwithpune-1849847";
    const location = "Online · National";

    await upsertBannerEvent({
      slug,
      title,
      description: `Interested in building AI agents, developing applications and solving real-world problems? Here's an opportunity to showcase your skills!

ChaiAndCode Hackathon is a National-Level Online Hackathon organised by HackWithPune, bringing together developers, designers and students to build innovative technology solutions.

🏆 Prize Pool: ₹30,000 + Internship Opportunities

Event Details
• Event Dates: 9–19 January 2027
• Registration Deadline: 8 January 2027
• Mode: Completely Online
• Team Size: 1–6 members
• Registration Fee: FREE (Round 1 and Round 2 are free. A ₹399 team participation fee applies only if selected for Round 3.)

Tracks
• Agentic AI
• Full Stack Development

Competition Format
• Round 1: PDF Submission (9–10 January) — Submit a PDF presenting your proposed solution.
• Round 2: Functional Product Development (11–14 January) — Convert your idea into a working product with a functional core workflow.
• Round 3: Final Product Improvement (16–19 January) — Improve your product, fix issues and deliver the promised features.

Prizes & Benefits
• Top 3 teams: ₹30,000 total prize pool
• Paid internship opportunities
• Pre-Placement Offer opportunities
• Incubation opportunities
• Free .xyz and .cv domains
• Verifiable digital certificates
• $100 Inkloom AI credits
• $500 Adaption platform credits
• $100 ASI credits`,
      date: new Date("2027-01-09T09:00:00+05:30"),
      location,
      teamMinSize: 1,
      teamMaxSize: 6,
      eventType: "TEAM",
      organizerId: hackWithPuneId,
      categoryId: hackathonCat.id,
      posterFile: `${ARTIFACT_DIR}/chaiandcode_hackathon_hero_1798015222884.jpg`,
      replaceBanner: false,
      buildDetails: (imageUrl) => ({
        basic: {
          title,
          category: hackathonCat.id,
          description:
            "National-level online hackathon by HackWithPune (9–19 Jan 2027) across Agentic AI & Full Stack Development tracks. Teams of 1–6, FREE Rounds 1–2, ₹30,000 prize pool + internships.",
          tags: ["Agentic AI", "Full Stack", "Online Hackathon", "HackWithPune", "Internships"],
          visibility: "PUBLIC",
        },
        schedule: {
          timezone: "Asia/Kolkata",
          start: "2027-01-09T09:00:00+05:30",
          end: "2027-01-19T23:59:00+05:30",
          registrationCloses: "2027-01-08T23:59:00+05:30",
        },
        venue: {
          venueType: "ONLINE",
          venueLocation: location,
          address: "Completely Online (Organised by HackWithPune)",
        },
        registration: {
          isTeam: true,
          minTeamSize: 1,
          maxTeamSize: 6,
          externalUrl,
          hideSeats: true,
        },
        pricing: {
          isFree: true,
          fee: 0,
          note: "Round 1 and Round 2 are FREE. A ₹399 team participation fee applies only if selected for Round 3.",
        },
        prizes: [
          {
            title: "Top 3 Teams Prize Pool",
            cashPrize: 30000,
            goodies:
              "₹30,000 total prize pool + Paid Internships, PPO & Incubation opportunities, Free .xyz & .cv domains, $100 Inkloom AI, $500 Adaption & $100 ASI credits",
          },
        ],
        rules: {
          eligibility: "Open to developers, designers, and students across India in teams of 1–6 members.",
          rulesText:
            "• Tracks: Agentic AI and Full Stack Development.\n• Round 1 (9–10 Jan): PDF Submission.\n• Round 2 (11–14 Jan): Functional Product Development.\n• Round 3 (16–19 Jan): Final Product Improvement.\n• Important: Round 1 and Round 2 are free. A ₹399 team participation fee applies only if selected for Round 3.\n• Registration Deadline: 8 January 2027.",
        },
        media: { banner: imageUrl },
      }),
    });
  }

  // 2. CODERRR HACKATHON 001 | ₹30,000 CASH PRIZE POOL
  {
    const slug = "coderrr-hackathon-001-viit-pune";
    const title = "CODERRR HACKATHON 001 | ₹30,000 CASH PRIZE POOL";
    const externalUrl =
      "https://unstop.com/hackathons/coderrr-hackathon-001-rs30000-cash-prize-pool-vishwakarma-institute-of-information-technology-viit-pune-mahar-1874821";
    const location = "Online · Worldwide";

    await upsertBannerEvent({
      slug,
      title,
      description: `Have an innovative idea? Here's an opportunity to turn it into reality! Participate in a worldwide online hackathon and showcase your problem-solving and development skills.

Coderrr Hackathon 001 is organised by Vishwakarma Institute of Information Technology (VIIT), Pune, bringing together students and developers from across the world.

🏆 Total Prize Pool: ₹30,000

Event Details
• Mode: Fully Online
• Participation: Worldwide
• Team Size: 2–4 members
• Registration Fee: FREE
• Maximum Capacity: 150 participants

Competition Format
• Round 1: The Plan (11–13 January 2027) — Submit a PPT explaining your understanding of the challenge, proposed solution, key features, technical approach and implementation plan.
• Round 2: The Build (14–19 January 2027) — Selected teams develop and submit a functional working prototype.
• Round 3: The Finish — Top 10 teams advance to the final stage to complete and showcase their solutions.

Prizes & Benefits
• ₹30,000 total cash prize pool for the top 3 teams
• Rank-specific winner certificates
• Participation certificates for eligible participants
• Opportunity to apply for incubation and product development support

Important Dates
• 6 January 2027: Registration deadline
• 10 January 2027: Accepted teams announced
• 11 January 2027: Official challenge reveal
• 18 January 2027: Project submission deadline

Official Website: https://www.coderrr.xyz`,
      date: new Date("2027-01-11T09:00:00+05:30"),
      location,
      teamMinSize: 2,
      teamMaxSize: 4,
      eventType: "TEAM",
      organizerId: viitPuneId,
      categoryId: hackathonCat.id,
      posterFile: `${ARTIFACT_DIR}/coderrr_hackathon_001_hero_1798015139170.jpg`,
      replaceBanner: false,
      buildDetails: (imageUrl) => ({
        basic: {
          title,
          category: hackathonCat.id,
          description:
            "Worldwide online hackathon organised by VIIT Pune (11–19 Jan 2027). Teams of 2–4, FREE registration, max 150 participants, ₹30,000 cash prize pool.",
          tags: ["Worldwide", "Online Hackathon", "VIIT Pune", "Cash Prize", "Software"],
          visibility: "PUBLIC",
        },
        schedule: {
          timezone: "Asia/Kolkata",
          start: "2027-01-11T09:00:00+05:30",
          end: "2027-01-19T23:59:00+05:30",
          registrationCloses: "2027-01-06T23:59:00+05:30",
        },
        venue: {
          venueType: "ONLINE",
          venueLocation: location,
          address: "Fully Online (Organised by VIIT, Pune)",
        },
        registration: {
          isTeam: true,
          minTeamSize: 2,
          maxTeamSize: 4,
          externalUrl,
          hideSeats: true,
        },
        pricing: {
          isFree: true,
          fee: 0,
        },
        prizes: [
          {
            title: "Top 3 Teams Cash Prize Pool",
            cashPrize: 30000,
            goodies:
              "₹30,000 cash prize pool + Rank-specific winner certificates + Participation certificates + Incubation & product development support",
          },
        ],
        rules: {
          eligibility: "Open to students and developers worldwide in teams of 2–4 members (max 150 participants).",
          rulesText:
            "• Round 1: The Plan (11–13 Jan 2027) — PPT submission.\n• Round 2: The Build (14–19 Jan 2027) — Functional working prototype.\n• Round 3: The Finish — Top 10 teams showcase their solutions.\n• Key Dates: 6 Jan Registration Deadline | 10 Jan Accepted Teams | 11 Jan Challenge Reveal | 18 Jan Submission Deadline.\n• Official Website: https://www.coderrr.xyz",
        },
        contact: {
          website: "https://www.coderrr.xyz",
        },
        media: { banner: imageUrl },
      }),
    });
  }

  // 3. SHAASTRA INTURN 2027 | Research & Internship Opportunity at IIT Madras
  {
    const slug = "shaastra-inturn-2027-iit-madras";
    const title = "SHAASTRA INTURN 2027 | Research & Internship Opportunity at IIT Madras";
    const externalUrl =
      "https://unstop.com/quiz/shaastra-inturn-2027-indian-institute-of-technology-iit-chennai-1774878";
    const location = "IIT Madras, Chennai";

    await upsertBannerEvent({
      slug,
      title,
      description: `Want to explore research opportunities and work alongside professors at one of India's premier institutes? Here's an exciting opportunity!

Shaastra InTurn 2027 is an initiative by Shaastra, IIT Madras, offering college students an opportunity to explore research projects and potential internship opportunities under IIT Madras professors.

Event Details
• Date: 6 January 2027
• Venue: IIT Madras, Chennai
• Participation: Individual
• Registration Deadline: 30 December 2026
• Registration Fee: Check Unstop registration page.

Who Can Apply?
• Undergraduate Students
• Postgraduate Students
• Engineering Students
• Management Students
• Arts, Commerce, Science and other streams
• Law and Medical Students

What You'll Get
• Opportunity to explore research projects under IIT Madras professors
• Visit IIT Madras research laboratories
• Interact with PhD scholars and understand ongoing research
• Submit your resume to professors for potential internship opportunities
• Possibility of being shortlisted through resume screening or interviews

How It Works
1. Organisers coordinate with professors regarding available research projects.
2. Students submit their resumes.
3. Participants visit research labs and interact with researchers.
4. Interested students' resumes are forwarded to professors for potential selection.`,
      date: new Date("2027-01-06T09:00:00+05:30"),
      location,
      teamMinSize: 1,
      teamMaxSize: 1,
      eventType: "INDIVIDUAL",
      organizerId: shaastraIitmId,
      categoryId: technicalCat.id,
      posterFile: `${ARTIFACT_DIR}/shaastra_inturn_2027_hero_1798015139605.jpg`,
      replaceBanner: false,
      buildDetails: (imageUrl) => ({
        basic: {
          title,
          category: technicalCat.id,
          description:
            "Research & internship opportunity by Shaastra, IIT Madras (6 Jan 2027). Visit IIT Madras labs, interact with PhD scholars, and submit resumes to professors. Register by 30 Dec 2026.",
          tags: ["IIT Madras", "Research", "Internship", "Shaastra", "Chennai"],
          visibility: "PUBLIC",
        },
        schedule: {
          timezone: "Asia/Kolkata",
          start: "2027-01-06T09:00:00+05:30",
          end: "2027-01-06T18:00:00+05:30",
          registrationCloses: "2026-12-30T23:59:00+05:30",
        },
        venue: {
          venueType: "OFFLINE",
          venueLocation: location,
          address: "Indian Institute of Technology (IIT) Madras, Chennai, Tamil Nadu",
        },
        registration: {
          isTeam: false,
          minTeamSize: 1,
          maxTeamSize: 1,
          externalUrl,
          hideSeats: true,
        },
        pricing: {
          isFree: true,
          fee: 0,
          note: "Check Unstop registration page for registration fee details.",
        },
        rules: {
          eligibility:
            "Open to Undergraduate, Postgraduate, Engineering, Management, Arts, Commerce, Science, Law, and Medical students.",
          rulesText:
            "• Individual participation.\n• 1. Organisers coordinate with professors on available research projects.\n• 2. Students submit their resumes.\n• 3. Participants visit IIT Madras research labs and interact with PhD scholars.\n• 4. Interested students' resumes are forwarded to professors for potential internship selection.\n• Registration Deadline: 30 December 2026.",
        },
        media: { banner: imageUrl },
      }),
    });
  }

  // 4. CADDATHON | Inter-College National Hackathon
  {
    const slug = "caddathon-inter-college-national-hackathon-cadd-centre";
    const title = "CADDATHON | Inter-College National Hackathon";
    const externalUrl = "https://unstop.com/hackathons/caddathon-cadd-centre-sriperumbudur-1866812";
    const location = "CADD Centre, Sriperumbudur, Chennai";

    await upsertBannerEvent({
      slug,
      title,
      description: `Interested in web development, electronics or 3D designing? Here's an opportunity to showcase your technical skills and compete for exciting cash prizes!

CADDATHON is an inter-college hackathon organised by CADD Centre Sriperumbudur, featuring three different competition divisions.

🏆 Total Prize Pool: ₹2,40,000

Event Details
• Event Dates: 16–17 January 2027
• Registration Deadline: 4 January 2027
• Venue: CADD Centre, Sriperumbudur, Chennai
• Mode: Online Screening + Offline Grand Finale
• Team Size: 1–4 members
• Registration Fee: FREE

Competition Divisions
• Web Development
• Embedded Electronics
• 3D Product Design & Development

Competition Format
• Round 1: Online Screening (3–5 January 2027) — Participants work on their selected division's problem statement and submit their solutions online:
  - Web Development: Working website/web app with live link and GitHub repository.
  - Embedded Electronics: Proposed solution and execution plan.
  - 3D Design: 3D model, render and documentation.
• Grand Finale (16–17 January 2027): Offline at CADD Centre, Sriperumbudur, Chennai.

Benefits
• Finalist certificates for all shortlisted teams
• Pre-Placement Interview opportunities in selected divisions
• Opportunity to showcase your technical skills to industry experts

Eligibility
• Undergraduate, postgraduate and diploma students
• Students from any recognised college
• Valid college ID mandatory`,
      date: new Date("2027-01-16T09:00:00+05:30"),
      location,
      teamMinSize: 1,
      teamMaxSize: 4,
      eventType: "TEAM",
      organizerId: caddCentreId,
      categoryId: hackathonCat.id,
      posterFile: `${ARTIFACT_DIR}/caddathon_2027_hero_v2_1798015168293.jpg`,
      replaceBanner: false,
      buildDetails: (imageUrl) => ({
        basic: {
          title,
          category: hackathonCat.id,
          description:
            "Inter-college national hackathon by CADD Centre Sriperumbudur, Chennai (16–17 Jan 2027). Divisions: Web Dev, Embedded Electronics & 3D Product Design. ₹2,40,000 prize pool, FREE registration.",
          tags: ["Web Development", "Embedded Electronics", "3D Design", "Chennai", "PPI"],
          visibility: "PUBLIC",
        },
        schedule: {
          timezone: "Asia/Kolkata",
          start: "2027-01-16T09:00:00+05:30",
          end: "2027-01-17T18:00:00+05:30",
          registrationCloses: "2027-01-04T23:59:00+05:30",
        },
        venue: {
          venueType: "HYBRID",
          venueLocation: location,
          address: "CADD Centre, Sriperumbudur, Chennai, Tamil Nadu",
        },
        registration: {
          isTeam: true,
          minTeamSize: 1,
          maxTeamSize: 4,
          externalUrl,
          hideSeats: true,
        },
        pricing: {
          isFree: true,
          fee: 0,
        },
        prizes: [
          {
            title: "Total Prize Pool",
            cashPrize: 240000,
            goodies:
              "₹2,40,000 total prize pool + Finalist certificates + Pre-Placement Interview (PPI) opportunities in selected divisions",
          },
        ],
        rules: {
          eligibility:
            "Undergraduate, postgraduate and diploma students from any recognised college (valid college ID mandatory). Teams of 1–4 members.",
          rulesText:
            "• Divisions: Web Development, Embedded Electronics, and 3D Product Design & Development.\n• Round 1 Online Screening (3–5 Jan 2027): Web Dev (live link + GitHub repo), Embedded Electronics (proposed solution + execution plan), 3D Design (3D model, render & documentation).\n• Offline Grand Finale: 16–17 January 2027 at CADD Centre, Sriperumbudur, Chennai.\n• Registration Deadline: 4 January 2027.",
        },
        media: { banner: imageUrl },
      }),
    });
  }

  console.log("All 4 events (ChaiAndCode, Coderrr 001, Shaastra InTurn 2027, CADDATHON) synced cleanly!");
})()
  .catch((err) => {
    console.error("Failed syncing events:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

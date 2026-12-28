// Idempotent seed/upsert for Overclock 2027 (FCRIT, Navi Mumbai),
// Nirmaan '27 (MPSTME, NMIMS Mumbai), and updated Inceptrix 3.0 (JAIN University, Bengaluru).
// Run: npx tsx prisma/addOverclockNirmaanInceptrix.ts
import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { ensureSeedOrganizer, upsertBannerEvent } from "./seedBanner";

const ARTIFACT_DIR = "/Users/vish/.gemini/antigravity-cli/brain/97b503c1-515d-4c8d-b911-1428cc3ceef5";

(async () => {
  const categories = await prisma.category.findMany({ select: { id: true, slug: true } });
  const hackathonCat = categories.find((c) => c.slug === "hackathons");
  if (!hackathonCat) throw new Error("Missing 'hackathons' category");

  const [fcritId, nmimsId, jainId] = await Promise.all([
    ensureSeedOrganizer({
      email: "fcrit@collegeevent.in",
      name: "IEEE FCRIT & Electrical Engineering Dept",
      college: "Fr. C. Rodrigues Institute of Technology (FCRIT), Vashi, Navi Mumbai",
      department: "Department of Electrical Engineering (IEEE FCRIT, EESA, ISLE)",
      position: "Overclock 2027 Organizing Committee",
      address: "Agnel Technical Education Complex, Sector 9A, Vashi, Navi Mumbai – 400703",
      website:
        "https://unstop.com/hackathons/overclock-agnel-charities-fr-c-rodrigues-institute-of-technology-vashi-navi-mumbai-1798677",
    }),
    ensureSeedOrganizer({
      email: "nmims@collegeevent.in",
      name: "SPARC MPSTME NMIMS Mumbai",
      college: "Mukesh Patel School of Technology Management and Engineering (MPSTME), NMIMS Mumbai",
      department: "SPARC (Smart Process Automation and Research Club), Dept. of Computer Engineering",
      position: "Nirmaan '27 Organizing Team",
      address: "Bhakti Vedanta Swami Marg, JVPD Scheme, Vile Parle West, Mumbai – 400056",
      website: "https://engineering.nmims.edu",
    }),
    ensureSeedOrganizer({
      email: "jain@collegeevent.in",
      name: "Tech Council, FET JAIN University",
      college: "JAIN University, Faculty of Engineering and Technology, Bengaluru",
      department: "Tech Council",
      position: "INCEPTRIX 3.0 Committee",
      address: "Jakkasandra Post, Kanakapura Road, Bengaluru, Karnataka",
      website:
        "https://unstop.com/hackathons/inceptrix-30-faculty-of-engineering-and-technology-jain-deemed-to-be-university-1794479",
    }),
  ]);

  // 1. OVERCLOCK 2027 – 24-Hour National-Level Hardware Hackathon | FCRIT, Navi Mumbai
  {
    const slug = "overclock-2027-24-hour-national-hardware-hackathon-fcrit";
    const title = "Overclock 2027 – 24-Hour National Hardware Hackathon | FCRIT";
    const externalUrl =
      "https://unstop.com/hackathons/overclock-agnel-charities-fr-c-rodrigues-institute-of-technology-vashi-navi-mumbai-1798677";
    const location = "FCRIT, Vashi, Navi Mumbai";

    await upsertBannerEvent({
      slug,
      title,
      description: `Have an innovative hardware idea and the skills to bring it to life? Design, build, and demonstrate real-world engineering solutions in an intensive 24-hour national-level hardware hackathon organised by the Department of Electrical Engineering, Fr. C. Rodrigues Institute of Technology (FCRIT), Vashi, in association with IEEE FCRIT Student Branch, EESA, and ISLE FCRIT.

Total Prize Pool: ₹75,000
• First Prize: ₹25,000 + Certificate
• Second Prize: ₹15,000 + Certificate
• Third Prize: ₹10,000 + Certificate
• Consolation & Category Prizes: ₹25,000

Event Details
• Team Size: 2–4 members (inter-college & cross-branch allowed)
• Round 1 Registration: Free (Online Technical Proposal)
• Round 2 Finale Fee: ₹1,770 per shortlisted team
• Eligibility: Undergraduate Engineering Students across India
• Mode: Online Qualifier followed by 24-Hour Offline Finale

Hackathon Domains
• Energy, Power & Sustainability
• Smart Home & Consumer Electronics
• Industrial Automation & Monitoring
• Defence & National Security
• Healthcare & Assistive Technology
• General Innovation & Open Track

Competition Format
1. Round 1 – Online Technical Proposal: Submit a technical proposal using the official 9-slide PPT template covering problem statement, solution, hardware architecture, components, and feasibility.
2. Round 2 – 24-Hour On-Campus Finale: Top 30 shortlisted teams (plus 5 waitlisted teams) design, assemble, wire, solder, program, and demonstrate a functional hardware prototype at FCRIT within 24 hours.

Important Dates
• Registration & Proposal Deadline: 20 December 2026
• Shortlist Announcement: 22 December 2026
• Finale Problem Statements Released: 22 January 2027
• 24-Hour Hackathon: 29–30 January 2027

What Finalists Receive
Dedicated 24-hour workstations, access to selected laboratory equipment, technical mentorship, meals & refreshments, overnight rest arrangements, event kits, and certificates.`,
      date: new Date("2027-01-29T09:00:00+05:30"),
      location,
      teamMinSize: 2,
      teamMaxSize: 4,
      eventType: "TEAM",
      organizerId: fcritId,
      categoryId: hackathonCat.id,
      posterFile: `${ARTIFACT_DIR}/overclock_2027_hero_poster_1797687171621.jpg`,
      replaceBanner: true,
      buildDetails: (imageUrl) => ({
        basic: {
          title,
          category: hackathonCat.id,
          description:
            "24-hour national-level hardware hackathon at FCRIT, Vashi, Navi Mumbai. Teams of 2–4, ₹75,000 prize pool. Free Round 1 proposal till 20 Dec 2026.",
          tags: ["Hardware Hackathon", "IoT", "Embedded Systems", "IEEE", "Navi Mumbai"],
          visibility: "PUBLIC",
        },
        schedule: {
          timezone: "Asia/Kolkata",
          start: "2027-01-29T09:00:00+05:30",
          end: "2027-01-30T09:00:00+05:30",
          registrationCloses: "2026-12-20T23:59:00+05:30",
        },
        venue: {
          venueType: "HYBRID",
          venueLocation: location,
          address: "Fr. C. Rodrigues Institute of Technology (FCRIT), Vashi, Navi Mumbai",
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
          note: "Round 1 is free. Shortlisted Round 2 finalist teams pay ₹1,770 per team.",
        },
        prizes: [
          { title: "First Prize", cashPrize: 25000, goodies: "₹25,000 + Certificate" },
          { title: "Second Prize", cashPrize: 15000, goodies: "₹15,000 + Certificate" },
          { title: "Third Prize", cashPrize: 10000, goodies: "₹10,000 + Certificate" },
          { title: "Consolation & Category Prizes", cashPrize: 25000, goodies: "₹25,000 across category awards" },
        ],
        rules: {
          eligibility:
            "Undergraduate Engineering students across India in teams of 2–4 members. Inter-college and cross-branch teams are permitted.",
          rulesText:
            "• Teams must consist of 2–4 members.\n• Round 1 participation (9-slide PPT technical proposal) is free.\n• Only shortlisted teams (top 30 + 5 waitlisted) pay ₹1,770 per team for the Round 2 offline finale.\n• Pre-assembled circuits and completed prototypes are strictly prohibited.\n• Final assembly, wiring, soldering, and coding must be completed on-campus during the 24-hour event.\n• Pure software or simulation-only projects are not eligible.",
          judgingCriteria:
            "Round 1 evaluates problem understanding, hardware architecture, component selection, and technical feasibility. Round 2 evaluates functional prototype execution, innovation, and live demonstration.",
        },
        media: { banner: imageUrl },
      }),
    });
  }

  // 2. NIRMAAN ’27 – National-Level Automation Hackathon | NMIMS Mumbai
  {
    const slug =
      "nirmaan-27-mukesh-patel-school-of-technology-management-and-engineering-nmims-mumbai";
    const title = "Nirmaan ’27 – National Automation Hackathon | NMIMS Mumbai";
    const externalUrl =
      "https://unstop.com/hackathons/nirmaan-27-mukesh-patel-school-of-technology-management-and-engineering-nmims-mumbai-1844726";
    const location = "MPSTME, NMIMS, Vile Parle, Mumbai";

    await upsertBannerEvent({
      slug,
      title,
      description: `Interested in Artificial Intelligence, Workflow Automation, and building solutions to real-world problems? Organised by SPARC (Smart Process Automation and Research Club), Department of Computer Engineering, Mukesh Patel School of Technology Management and Engineering (MPSTME), NMIMS Mumbai, in collaboration with SheBuilds, Nirmaan ’27 is a national-level hackathon focused on AI and workflow automation.

Total Prize Pool: ₹20,000
• First Prize: ₹11,000 + Goodies
• Second Prize: ₹6,000 + Goodies
• Third Prize: ₹3,000 + Goodies
• Best All-Girls Team: Special prize from SheBuilds

Event Details
• Team Size: 1–3 members (solo participation & cross-college teams allowed)
• Theme: AI & Workflow Automation
• Eligibility: Undergraduate, Postgraduate, Engineering, Management, Arts, Commerce, Science, and other students across all skill levels
• Mode: Online qualifier followed by an offline Grand Finale

Competition Format
1. Round 1 – Online Qualifier (1–23 January 2027): Choose a problem statement, develop a working AI / workflow automation prototype, and submit it.
2. Round 2 – Grand Finale (30 January 2027): Shortlisted teams present their solutions through a live demo and PPT before the judging panel at MPSTME, NMIMS Mumbai, along with their GitHub repository.

Important Dates
• Registration Deadline: 20 January 2027
• Online Qualifier: 1–23 January 2027
• Shortlisted Teams Announcement: 24 January 2027 (Tentative)
• Grand Finale: 30 January 2027

Important Guidelines
• Solo participation is allowed and cross-college teams are permitted.
• Each participant can be part of only one team.
• All finalist team members must attend the offline finale in person and carry valid college ID and government ID.
• Top-performing teams may receive paid internship interview opportunities through industry partners.`,
      date: new Date("2027-01-30T09:00:00+05:30"),
      location,
      teamMinSize: 1,
      teamMaxSize: 3,
      eventType: "TEAM",
      organizerId: nmimsId,
      categoryId: hackathonCat.id,
      posterFile: `${ARTIFACT_DIR}/nirmaan_27_hero_poster_1797687169651.jpg`,
      replaceBanner: true,
      buildDetails: (imageUrl) => ({
        basic: {
          title,
          category: hackathonCat.id,
          description:
            "National-level AI & Workflow Automation hackathon by SPARC (MPSTME, NMIMS Mumbai) & SheBuilds. Teams of 1–3, ₹20,000 prize pool. Grand Finale on 30 Jan 2027.",
          tags: ["AI", "Workflow Automation", "Hackathon", "NMIMS", "Mumbai"],
          visibility: "PUBLIC",
        },
        schedule: {
          timezone: "Asia/Kolkata",
          start: "2027-01-30T09:00:00+05:30",
          end: "2027-01-30T19:00:00+05:30",
          registrationCloses: "2027-01-20T23:59:00+05:30",
        },
        venue: {
          venueType: "HYBRID",
          venueLocation: location,
          address: "MPSTME, NMIMS, Vile Parle West, Mumbai, Maharashtra – 400056",
        },
        registration: {
          isTeam: true,
          minTeamSize: 1,
          maxTeamSize: 3,
          externalUrl,
          hideSeats: true,
        },
        pricing: {
          isFree: true,
          fee: 0,
          ticketingEnabled: false,
          payAtVenue: false,
        },
        prizes: [
          { title: "First Prize", cashPrize: 11000, goodies: "₹11,000 + Goodies" },
          { title: "Second Prize", cashPrize: 6000, goodies: "₹6,000 + Goodies" },
          { title: "Third Prize", cashPrize: 3000, goodies: "₹3,000 + Goodies" },
          { title: "Best All-Girls Team", goodies: "Special prize from SheBuilds" },
        ],
        rules: {
          eligibility:
            "Open to Undergraduate, Postgraduate, Engineering, Management, Arts, Commerce, Science, and other students across India. Teams of 1–3 members.",
          rulesText:
            "• Solo participation and cross-college teams are allowed.\n• Each participant can be part of only one team.\n• Round 1 (1–23 Jan 2027): Submit a working AI/automation prototype.\n• Round 2 Grand Finale (30 Jan 2027): Shortlisted teams must attend in person at MPSTME, NMIMS Mumbai with college ID, government ID, live demo, PPT, and GitHub repository.",
        },
        media: { banner: imageUrl },
      }),
    });
  }

  // 3. INCEPTRIX 3.0 – National Innovation & Technology Hackathon | JAIN University, Bengaluru
  {
    const slug = "inceptrix-3-0-jain-university-bengaluru";
    const title = "Inceptrix 3.0 – National Innovation Hackathon | JAIN University";
    const externalUrl =
      "https://unstop.com/hackathons/inceptrix-30-faculty-of-engineering-and-technology-jain-deemed-to-be-university-1794479";
    const location = "JAIN University, Bengaluru, Karnataka";

    await upsertBannerEvent({
      slug,
      title,
      description: `Have an innovative idea and want to turn it into a real-world solution? Organised by the Tech Council, Faculty of Engineering & Technology, JAIN (Deemed-to-be-University), Bengaluru, INCEPTRIX 3.0 is a national-level innovation and technology hackathon focused on transforming creative ideas into impactful solutions.

Total Prize Pool: ₹2,50,000
• Grand Champions: ₹1,25,000 + Certificate
• First Runners-up: ₹75,000 + Certificate
• Second Runners-up: ₹50,000 + Certificate

Event Details
• Team Size: 4–5 members (at least one female participant mandatory)
• Registration Fee: Free for Round 1 (₹1,000 per team for shortlisted Round 2 finalists)
• Eligibility: Undergraduate, Postgraduate, Engineering, Management, Arts, Commerce, Science, Law, and Medical students
• Competition Mode: Hybrid (Online + Offline)

Competition Format
1. Round 1 – Online Idea & Prototype Submission: Submit a structured presentation outlining the problem statement, proposed solution, technology stack, feasibility, and implementation approach.
2. Evaluation & Finalist Announcement (10 January 2027): Submissions evaluated on innovation, originality, technical feasibility, and real-world impact.
3. Round 2 – On-Ground Hackathon (19–20 February 2027): Shortlisted teams complete final round registration (11–20 Jan 2027), build their solutions, and present before the jury at JAIN University, Bengaluru.

Important Dates
• Registration & Submission Deadline: 24 December 2026
• Finalist Announcement: 10 January 2027
• Final Round Registration: 11–20 January 2027
• On-Ground Hackathon: 19–20 February 2027`,
      date: new Date("2027-02-19T09:00:00+05:30"),
      location,
      teamMinSize: 4,
      teamMaxSize: 5,
      eventType: "TEAM",
      organizerId: jainId,
      categoryId: hackathonCat.id,
      posterFile: "",
      replaceBanner: false,
      buildDetails: (imageUrl) => ({
        basic: {
          title,
          category: hackathonCat.id,
          description:
            "National innovation & technology hackathon at JAIN University FET, Bengaluru. Teams of 4–5 (min 1 female participant), ₹2,50,000 prize pool. Round 1 deadline 24 Dec 2026.",
          tags: ["Hackathon", "Innovation", "National", "Bengaluru", "JAIN University"],
          visibility: "PUBLIC",
        },
        schedule: {
          timezone: "Asia/Kolkata",
          start: "2027-02-19T09:00:00+05:30",
          end: "2027-02-20T18:00:00+05:30",
          registrationCloses: "2026-12-24T23:59:00+05:30",
        },
        venue: {
          venueType: "HYBRID",
          venueLocation: location,
          address: "JAIN (Deemed-to-be-University), Faculty of Engineering and Technology, Bengaluru, Karnataka",
        },
        registration: {
          isTeam: true,
          minTeamSize: 4,
          maxTeamSize: 5,
          externalUrl,
          hideSeats: true,
        },
        pricing: {
          isFree: true,
          fee: 0,
          note: "Round 1 is free. Shortlisted teams pay ₹1,000 per team for Round 2.",
        },
        prizes: [
          { title: "Grand Champions", cashPrize: 125000, goodies: "₹1,25,000 + Certificate" },
          { title: "First Runners-up", cashPrize: 75000, goodies: "₹75,000 + Certificate" },
          { title: "Second Runners-up", cashPrize: 50000, goodies: "₹50,000 + Certificate" },
        ],
        rules: {
          eligibility:
            "Undergraduate, Postgraduate, Engineering, Management, Arts, Commerce, Science, Law, and Medical students in teams of 4–5 members. At least one female participant is mandatory in every team.",
          rulesText:
            "• Teams must consist of 4–5 members with at least one female participant.\n• Round 1 idea & prototype submission is free (deadline 24 Dec 2026).\n• Shortlisted teams must complete Final Round registration (11–20 Jan 2027) and pay ₹1,000 per team.\n• Shortlisted teams must attend the on-ground hackathon (19–20 Feb 2027) in person at JAIN University, Bengaluru.",
          judgingCriteria:
            "Innovation, originality, technical feasibility, technology stack & implementation approach, and potential real-world impact.",
        },
        media: { banner: imageUrl },
      }),
    });
  }

  console.log("All 3 events synced cleanly!");
})()
  .catch((err) => {
    console.error("Failed adding events:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

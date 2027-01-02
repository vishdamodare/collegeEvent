// Idempotent seed/upsert for Showdownn 2027 – National Level Hackathon | NIT Durgapur.
// Run: npx tsx prisma/addShowdownn2027.ts
import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { NO_LIMIT, ensureSeedOrganizer, upsertBannerEvent } from "./seedBanner";

const POSTER_FILE =
  "/var/folders/kw/1fgz9xns3d73c4_b3s_2fx1m0000gn/T/TemporaryItems/NSIRD_screencaptureui_3aBjbg/Screenshot 2027-01-02 at 1.28.33\u202fPM.png";

const ORGANIZER_NAME = "GNU/Linux Users' Group (GLUG), NIT Durgapur";
const ORGANIZER_EMAIL = "glug-nitdgp@collegeevent.in";
const DISCORD_URL = "https://discord.com/invite/GefAtT5BdQ";
const EXTERNAL_URL =
  "https://unstop.com/hackathons/showdownn-mukti-nit-durgapur-1865347";
const SLUG = "showdownn-2027-nit-durgapur";
const TITLE = "Showdownn 2027 – National Level Hackathon | NIT Durgapur";
const LOCATION = "NIT Durgapur, West Bengal, India";

const DESCRIPTION = `Showdownn 2027 is a national-level hackathon organized by GNU/Linux Users' Group (GLUG), NIT Durgapur, as part of Mukti. The hackathon brings together innovative minds to solve real-world challenges across two major domains: FinTech and Logistics & Supply Chain.

Participants will work on industry-relevant problem statements, develop innovative solutions, and showcase their technical skills. Selected teams will be invited to NIT Durgapur campus for the final round.

Event Details
• Event Name: Showdownn 2027
• Event Type: Hackathon (National Level)
• Mode: Online Idea Submission + Offline Final Round
• Organizer: GNU/Linux Users' Group (GLUG), NIT Durgapur
• Fest: Mukti
• Team Size: 2–4 Members
• Registration Fee: Free
• Prize Pool: ₹20,000 worth of rewards, goodies and swags
• Venue: GLUG, National Institute of Technology (NIT), Durgapur, West Bengal, India

Domains / Problem Statements

1. FinTech
• Flash-Sale Lending & Responsible BNPL Underwriting
• Recurring-Mandate & Subscription-Trap Firewall
• Seasonal Financial Advisory for Rural Micro-Entrepreneurs

2. Logistics & Supply Chain
• Hyperlocal Dark-Store Surge Orchestration
• Multi-Echelon Inventory Allocation
• Agricultural Supply-Chain Transparency

Eligibility Criteria
• Open to all college students, irrespective of year or specialization.
• Teams of 2–4 members are allowed.
• Inter-college and inter-specialization teams are welcome.
• Registration is free for all eligible participants.
• Selected teams must pay minimal convenience charges for accommodation and food facilities.

Stages & Timeline

Idea Submission Round (Online)
• Teams must submit their initial PPT and prototype.
• Participants should explain their approach, proposed solution and design direction.
• Problem statements must be reviewed thoroughly before submission.

Final Round (Offline – NIT Durgapur)
• Shortlisted teams will be invited to NIT Durgapur campus.
• Teams will present and demonstrate their solutions.

Important Dates
• Idea Submission Opens: 15 December 2026
• Registration Deadline: 5 January 2027
• Idea Submission Deadline: 5 January 2027
• Note: The event timeline shows 5:00 PM IST, while the important dates section shows 11:59 PM IST. Confirm the final deadline with the organizers.

Rewards & Prizes
• Prize Pool: ₹20,000 worth of rewards, goodies and swags
• Domain-wise rewards
• Participation certificates & recognition for outstanding projects
• Networking opportunities with industry mentors and tech experts

Community
• Official Discord: ${DISCORD_URL}

Build. Innovate. Compete. Join Showdownn 2027!`;

(async () => {
  const category = await prisma.category.findUnique({
    where: { slug: "hackathons" },
    select: { id: true },
  });
  if (!category) throw new Error("Missing category: hackathons");

  const organizerId = await ensureSeedOrganizer({
    email: ORGANIZER_EMAIL,
    name: ORGANIZER_NAME,
    college: "National Institute of Technology (NIT), Durgapur",
    department: "GNU/Linux Users' Group (GLUG)",
    position: "Mukti Organizing Team",
    address: LOCATION,
    website: DISCORD_URL,
  });

  await upsertBannerEvent({
    slug: SLUG,
    title: TITLE,
    description: DESCRIPTION,
    date: new Date("2027-01-05T17:00:00+05:30"),
    location: LOCATION,
    eventType: "TEAM",
    teamMinSize: 2,
    teamMaxSize: 4,
    organizerId,
    categoryId: category.id,
    posterFile: POSTER_FILE,
    replaceBanner: true,
    buildDetails: (imageUrl) => ({
      basic: {
        title: TITLE,
        slug: SLUG,
        category: category.id,
        shortDescription:
          "National-level hackathon by GLUG, NIT Durgapur (Mukti) across FinTech and Logistics & Supply Chain. Free entry, teams of 2–4, ₹20,000 prize pool.",
        description: DESCRIPTION,
        tags: [
          "Showdownn 2027",
          "NIT Durgapur",
          "GLUG",
          "Mukti",
          "Hackathon",
          "FinTech",
          "Logistics",
          "Supply Chain",
          "National",
        ],
        visibility: "PUBLIC",
        isFeatured: true,
      },
      media: { banner: imageUrl },
      rules: {
        eligibility:
          "Open to all college students irrespective of year or specialization. Teams of 2–4 members; inter-college and inter-specialization teams are welcome.",
        requirements:
          "Submit your initial PPT and prototype explaining your approach, proposed solution, and design direction for the Online Idea Submission round.",
        instructions:
          "Shortlisted teams will be invited to NIT Durgapur campus for the offline final round. Selected teams pay minimal convenience charges for accommodation and food facilities.",
        prizes: [
          {
            title: "Total Prize Pool",
            amount: "₹20,000 worth of rewards, goodies & swags",
          },
          {
            title: "Domain-wise Rewards",
            amount: "FinTech & Logistics & Supply Chain winners",
          },
          {
            title: "Perks",
            amount: "Certificates, mentor networking & project recognition",
          },
        ],
        faqs: [
          {
            question: "Who is eligible to participate in Showdownn 2027?",
            answer:
              "All college students across any year or specialization can participate in teams of 2–4 members. Inter-college and inter-specialization teams are welcome.",
          },
          {
            question: "What is the registration fee?",
            answer:
              "Registration is completely free. Shortlisted teams attending the offline final round at NIT Durgapur pay minimal convenience charges for accommodation and food.",
          },
          {
            question: "What are the hackathon domains?",
            answer:
              "FinTech (Flash-Sale Lending & BNPL, Recurring-Mandate Firewall, Rural Micro-Entrepreneur Advisory) and Logistics & Supply Chain (Dark-Store Surge Orchestration, Multi-Echelon Inventory Allocation, Agricultural Supply-Chain Transparency).",
          },
          {
            question: "Where can I join the community for updates?",
            answer: `Join the official Discord community: ${DISCORD_URL}`,
          },
        ],
      },
      venue: {
        venueType: "HYBRID",
        venueLocation: LOCATION,
        address: "GLUG, National Institute of Technology (NIT), Durgapur, West Bengal, India",
      },
      contact: {
        coordinatorName: ORGANIZER_NAME,
        coordinatorEmail: ORGANIZER_EMAIL,
        coordinatorPhone: "",
        website: DISCORD_URL,
      },
      pricing: {
        fee: 0,
        isFree: true,
        payAtVenue: false,
        ticketingEnabled: false,
      },
      schedule: {
        start: new Date("2027-01-05T17:00:00+05:30").toISOString(),
        end: new Date("2027-01-05T23:59:59+05:30").toISOString(),
        registrationCloses: new Date("2027-01-05T23:59:59+05:30").toISOString(),
        timezone: "Asia/Kolkata",
      },
      registration: {
        isTeam: true,
        minTeamSize: 2,
        maxTeamSize: 4,
        maxRegistrations: NO_LIMIT,
        hideSeats: true,
        externalUrl: EXTERNAL_URL,
      },
      certificates: { autoGenerate: false },
    }),
  });

  console.log("Seeded Showdownn 2027:", SLUG);
  process.exit(0);
})();

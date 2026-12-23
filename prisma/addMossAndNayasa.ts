// Idempotent seed/upsert for MOSS INFERENCE HACKATHON (AI House & HiDevs)
// and NAYASA HackFest '26 (NAYASA).
// Run: npx tsx prisma/addMossAndNayasa.ts
import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { ensureSeedOrganizer, upsertBannerEvent } from "./seedBanner";

const ARTIFACT_DIR = "/Users/vish/.gemini/antigravity-cli/brain/97b503c1-515d-4c8d-b911-1428cc3ceef5";

(async () => {
  const categories = await prisma.category.findMany({ select: { id: true, slug: true } });
  const hackathonCat = categories.find((c) => c.slug === "hackathons");
  if (!hackathonCat) throw new Error("Missing 'hackathons' category");

  const [aiHouseId, nayasaId] = await Promise.all([
    ensureSeedOrganizer({
      email: "aihouse@collegeevent.in",
      name: "AI House & HiDevs",
      college: "AI House & HiDevs",
      department: "Developer Ecosystem",
      position: "Hackathon Organizers",
      address: "AI House, Bengaluru (Multi-city: Bengaluru, Pune & Indore)",
      website:
        "https://unstop.com/hackathons/moss-inference-hackathon-bengaluru-edition-build-sub-200ms-ai-agents-moss-inference-hackathon-blr-hidevs-1856898",
    }),
    ensureSeedOrganizer({
      email: "nayasa@collegeevent.in",
      name: "NAYASA HackFest Team",
      college: "NAYASA",
      department: "Hackathon Organizing Committee",
      position: "Event Organizers",
      address: "Online, India",
      website:
        "https://docs.google.com/forms/d/e/1FAIpQLSePSagX3z5XeIGloyxiEXGuQH5xBtK4aYgV3mXkxwVat6sAoQ/viewform",
    }),
  ]);

  // 1. MOSS INFERENCE HACKATHON | Build Sub-200ms AI Agents
  {
    const slug = "moss-inference-hackathon-build-sub-200ms-ai-agents";
    const title = "MOSS INFERENCE HACKATHON | Build Sub-200ms AI Agents";
    const externalUrl =
      "https://unstop.com/hackathons/moss-inference-hackathon-bengaluru-edition-build-sub-200ms-ai-agents-moss-inference-hackathon-blr-hidevs-1856898";
    const location = "AI House, Bengaluru (Bengaluru • Pune • Indore)";

    await upsertBannerEvent({
      slug,
      title,
      description: `Interested in Artificial Intelligence and building next-generation AI agents? Organised by AI House and HiDevs, the Moss Inference Hackathon brings together builders from Bengaluru, Pune, and Indore to build sub-200ms high-performance AI agents.

Prize Pool: ₹50,000 per city (Cash + LLM Token Credits)
• 1st Prize: ₹10,000 + 15M LLM Token Credits
• 2nd Prize: ₹7,000 + 10M LLM Token Credits
• 3rd Prize: ₹5,000 + 5M LLM Token Credits
• 4th Prize: ₹3,000 + 3M LLM Token Credits
• 5th Prize: ₹1,000 + 2M LLM Token Credits

Event Details
• Mode: Online Build Phase + Offline Grand Finale
• Location: AI House, Bengaluru (Pune Finale: 23 Jan 2027 · Bengaluru Finale: 24 Jan 2027)
• Team Size: 1–2 members
• Registration Fee: FREE

Choose Your Track
• Voice AI: Build real-time voice assistants.
• Personal Agents: Create AI assistants with memory that can perform actions across apps.
• Long-Horizon Agents: Build AI agents capable of handling complex, multi-step tasks.

Important Dates
• Official Online Kickoff: 24 December 2026
• Registration Deadline: 19 January 2027
• Pune Grand Finale: 23 January 2027
• Bengaluru Grand Finale: 24 January 2027

Additional Benefits
• Digital certificates for qualifying submissions
• Mentorship and feedback from AI experts
• Special awards, goodies, and referral rewards
• LinkedIn build-streak rewards

Important Note: Moss Inference is mandatory for all hackathon submissions.`,
      date: new Date("2027-01-24T09:00:00+05:30"),
      location,
      teamMinSize: 1,
      teamMaxSize: 2,
      eventType: "TEAM",
      organizerId: aiHouseId,
      categoryId: hackathonCat.id,
      posterFile: `${ARTIFACT_DIR}/moss_inference_hackathon_hero_1797749017711.jpg`,
      replaceBanner: false,
      buildDetails: (imageUrl) => ({
        basic: {
          title,
          category: hackathonCat.id,
          description:
            "Build sub-200ms AI agents at the Moss Inference Hackathon by AI House & HiDevs (Bengaluru, Pune, Indore). Teams of 1–2, FREE registration, ₹50,000/city prize pool.",
          tags: ["AI Agents", "Voice AI", "LLM", "Bengaluru", "Pune", "Indore"],
          visibility: "PUBLIC",
        },
        schedule: {
          timezone: "Asia/Kolkata",
          start: "2027-01-24T09:00:00+05:30",
          end: "2027-01-24T20:00:00+05:30",
          registrationCloses: "2027-01-19T23:59:00+05:30",
        },
        venue: {
          venueType: "HYBRID",
          venueLocation: location,
          address: "AI House, Bengaluru (Multi-city editions in Bengaluru, Pune & Indore)",
        },
        registration: {
          isTeam: true,
          minTeamSize: 1,
          maxTeamSize: 2,
          externalUrl,
          hideSeats: true,
        },
        pricing: {
          isFree: true,
          fee: 0,
        },
        prizes: [
          { title: "1st Prize", cashPrize: 10000, goodies: "₹10,000 + 15M LLM Token Credits" },
          { title: "2nd Prize", cashPrize: 7000, goodies: "₹7,000 + 10M LLM Token Credits" },
          { title: "3rd Prize", cashPrize: 5000, goodies: "₹5,000 + 5M LLM Token Credits" },
          { title: "4th Prize", cashPrize: 3000, goodies: "₹3,000 + 3M LLM Token Credits" },
          { title: "5th Prize", cashPrize: 1000, goodies: "₹1,000 + 2M LLM Token Credits" },
        ],
        rules: {
          eligibility: "Open to AI builders and students across Bengaluru, Pune, and Indore in teams of 1–2 members.",
          rulesText:
            "• Moss Inference is mandatory for all hackathon submissions.\n• Tracks: Voice AI, Personal Agents, and Long-Horizon Agents.\n• Official Online Kickoff: 24 December 2026 | Registration Deadline: 19 January 2027.\n• Pune Grand Finale: 23 January 2027 | Bengaluru Grand Finale: 24 January 2027.",
        },
        media: { banner: imageUrl },
      }),
    });
  }

  // 2. NAYASA HackFest '26 | 12-Hour National Online Hackathon
  {
    const slug = "nayasa-hackfest-26-12-hour-national-online-hackathon";
    const title = "NAYASA HackFest '26 | 12-Hour National Online Hackathon";
    const externalUrl =
      "https://docs.google.com/forms/d/e/1FAIpQLSePSagX3z5XeIGloyxiEXGuQH5xBtK4aYgV3mXkxwVat6sAoQ/viewform";
    const location = "Online · National";

    await upsertBannerEvent({
      slug,
      title,
      description: `Have an innovative idea? Put your creativity and technical skills to the test at NAYASA HackFest '26 — a 12-hour national online hackathon where college students across India compete, solve real-world challenges, and build innovative solutions.

Total Prize Pool: ₹7,500
• Certificates and goodies for winners
• Digital certificates for all participants

Event Details
• Event Dates: 26–27 December 2026 (12 Hours)
• Registration Deadline: 25 December 2026
• Mode: Online
• Team Size: 1–4 members

Tracks
• Software Development
• Hardware Innovation

Problem Domains
• Space Debris
• Electric Vehicles
• Agriculture
• Traffic

Registration Fees
• 1 Member: ₹99
• 2 Members: ₹179
• 3 Members: ₹249
• 4 Members: ₹299`,
      date: new Date("2026-12-26T20:00:00+05:30"),
      location,
      teamMinSize: 1,
      teamMaxSize: 4,
      eventType: "TEAM",
      organizerId: nayasaId,
      categoryId: hackathonCat.id,
      posterFile: `${ARTIFACT_DIR}/nayasa_hackfest_26_hero_1797749019948.jpg`,
      replaceBanner: false,
      buildDetails: (imageUrl) => ({
        basic: {
          title,
          category: hackathonCat.id,
          description:
            "12-hour national online hackathon (26–27 Dec 2026) across Software Development & Hardware Innovation tracks. Domains: Space Debris, EVs, Agriculture & Traffic. ₹7,500 prize pool.",
          tags: ["Online Hackathon", "Hardware", "Space", "EV", "Agriculture"],
          visibility: "PUBLIC",
        },
        schedule: {
          timezone: "Asia/Kolkata",
          start: "2026-12-26T20:00:00+05:30",
          end: "2026-12-27T08:00:00+05:30",
          registrationCloses: "2026-12-25T23:59:00+05:30",
        },
        venue: {
          venueType: "ONLINE",
          venueLocation: location,
          address: "Online, India",
        },
        registration: {
          isTeam: true,
          minTeamSize: 1,
          maxTeamSize: 4,
          externalUrl,
          hideSeats: true,
        },
        pricing: {
          isFree: false,
          fee: 99,
          note: "1 Member: ₹99 · 2 Members: ₹179 · 3 Members: ₹249 · 4 Members: ₹299",
        },
        prizes: [
          {
            title: "Total Prize Pool",
            cashPrize: 7500,
            goodies: "₹7,500 Prize Pool + Winner Goodies & Certificates + Participation Certificates",
          },
        ],
        rules: {
          eligibility: "Open to college students from across India in teams of 1–4 members.",
          rulesText:
            "• Duration: 12 hours (26–27 December 2026).\n• Tracks: Software Development & Hardware Innovation.\n• Problem Domains: Space Debris, Electric Vehicles, Agriculture, Traffic.\n• Registration Fee: 1 Member ₹99 | 2 Members ₹179 | 3 Members ₹249 | 4 Members ₹299.\n• Registration closes 25 December 2026.",
        },
        media: { banner: imageUrl },
      }),
    });
  }

  console.log("Both Moss Inference & NAYASA HackFest '26 synced cleanly!");
})()
  .catch((err) => {
    console.error("Failed syncing Moss & NAYASA:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

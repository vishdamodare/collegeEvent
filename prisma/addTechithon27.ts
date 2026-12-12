// One-off: TECHITHON'27 website building competition at Atharva University. Run: npx tsx prisma/addTechithon27.ts
import "dotenv/config";
import { prisma } from "../src/lib/prisma";

const title = "TECHITHON'27 – Website Building Competition";
const slug = "techithon-27";
const venue = "Atharva University Campus, Mumbai";
const banner = "/campuses/techithon-27-hero.png";
const NO_LIMIT = 1_000_000; // same placeholder the organizer form uses for "No limit"
const description = `On the occasion of our 50th Project Friday, here is your chance to showcase your creativity and coding skills.

Build a stunning, interactive website for TECHITHON'27 that includes:
• A classy, attractive homepage, with special focus on the front-page design
• A fully functional TECHITHON'27 fest registration system
• Games and interactive activities
• Technical events, competitions and event details
• Promotion of Atharva University and TECHITHON'27

Date: Friday, 4th December
Venue: ${venue}
Open to ALL students.

The best website developer wins a prize worth ₹5,000.

Think. Create. Innovate. Build the digital face of TECHITHON'27!`;

(async () => {
  const user = await prisma.user.findUniqueOrThrow({ where: { email: "atharvauniversity@collegeevent.in" } });
  const cat = await prisma.category.findUniqueOrThrow({ where: { slug: "technical" } });
  const start = "2026-12-04T10:00:00+05:30";
  const details = {
    basic: {
      title, slug, category: "technical",
      shortDescription: "Build the digital face of TECHITHON'27. Best website developer wins ₹5,000. Open to all students.",
      description,
      tags: ["TECHITHON'27", "Web development", "Competition", "Project Friday", "Atharva University"],
      visibility: "PUBLIC", isFeatured: true,
    },
    schedule: { registrationOpens: new Date().toISOString(), registrationCloses: start, start, timezone: "Asia/Kolkata" },
    venue: { venueType: "OFFLINE", venueLocation: venue, address: "Atharva University, Mumbai", googleMapsLink: "https://maps.google.com/?q=Atharva+University+Mumbai" },
    registration: { quickRegister: true, isTeam: false, minTeamSize: 1, maxTeamSize: 1, maxRegistrations: NO_LIMIT, isWaitingListEnabled: false, requireApproval: false, allowMultiple: false },
    pricing: { isFree: true, fee: 0, couponCodes: [] },
    media: { banner },
    rules: {
      eligibility: "Open to all students.",
      instructions: "Build a website for TECHITHON'27 with: an attractive homepage (focus on the front-page design), a working fest registration system, games and interactive activities, technical events and competition details, and promotion of Atharva University and TECHITHON'27.",
      judgingCriteria: "Front-page design, working registration system, interactivity and games, completeness of event details, and how well it promotes Atharva University and TECHITHON'27.",
      prizes: [{ title: "Best Website Developer", cashPrize: 5000 }],
      faqs: [],
    },
    contact: { coordinatorName: "Atharva University", coordinatorEmail: user.email, coordinatorPhone: "", website: "https://atharvauniversity.org" },
    certificates: { autoGenerate: false },
  };
  const data = { title, description, date: new Date(start), location: venue, capacity: NO_LIMIT, status: "COMPLETED" as const, isClosed: true, eventType: "INDIVIDUAL", teamMinSize: 1, teamMaxSize: 1, details, organizerId: user.id, categoryId: cat.id };
  await prisma.event.upsert({
    where: { slug },
    update: { ...data, images: { deleteMany: {}, create: { url: banner, isHero: true } } },
    create: { ...data, slug, images: { create: { url: banner, isHero: true } } },
  });
  console.log("ok /events/" + slug);
  process.exit(0);
})();

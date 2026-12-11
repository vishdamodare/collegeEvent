// One-off: Project Friday 50 at Atharva University. Run: npx tsx prisma/addProjectFriday50.ts
import "dotenv/config";
import { prisma } from "../src/lib/prisma";

const FORM = "https://docs.google.com/forms/d/e/1FAIpQLSfedfvKn2ChjAFpT1hdBCmGO_E35fBs_13ETYFN3lKtmeUPUA/viewform?usp=header";
const title = "Project Friday 50";
const slug = "project-friday-50";
const venue = "Atharva University Campus, Mumbai";
const banner = "/campuses/project-friday-50-hero2.png";
const description = `Project Friday 50 is an event bringing together creativity, innovation, collaboration and new ideas. Showcase your talents, share your ideas, connect with passionate minds and take away an unforgettable learning experience.

What's in store for you?
• Showcase your creativity and innovative ideas
• Connect and collaborate with fellow participants
• Explore exciting challenges and opportunities
• Gain valuable insights and unforgettable experiences

Date: 4th December
Time: 10:00 AM – 12:00 PM
Institution: Atharva University, Mumbai
Venue: ${venue}

Only the top 50 selected teams can participate.

Registrations are now open: tap Register on this page.

PROJECT FRIDAY 50 – INNOVATE. CREATE. PRESENT.`;

(async () => {
  const user = await prisma.user.findUniqueOrThrow({ where: { email: "atharvauniversity@collegeevent.in" } });
  const cat = await prisma.category.findUniqueOrThrow({ where: { slug: "startup" } });
  const start = "2026-12-04T10:00:00+05:30", end = "2026-12-04T12:00:00+05:30";
  const details = {
    basic: { title, slug, category: "startup", shortDescription: "Innovate. Create. Present. Only for the top 50 selected teams. Atharva University, Mumbai.", description, tags: ["Project Friday", "Innovation", "Atharva University"], visibility: "PUBLIC", isFeatured: false },
    schedule: { registrationOpens: new Date().toISOString(), registrationCloses: start, start, end, timezone: "Asia/Kolkata" },
    venue: { venueType: "OFFLINE", venueLocation: venue, address: "Atharva University, Mumbai", googleMapsLink: "https://maps.google.com/?q=Atharva+University+Mumbai" },
    registration: { quickRegister: true, isTeam: false, minTeamSize: 1, maxTeamSize: 1, maxRegistrations: 50, isWaitingListEnabled: false, requireApproval: false, allowMultiple: false },
    pricing: { isFree: true, fee: 0, couponCodes: [] },
    media: { banner },
    rules: { eligibility: "", instructions: "", judgingCriteria: "", prizes: [], faqs: [] },
    contact: { coordinatorName: "Atharva University", coordinatorEmail: user.email, coordinatorPhone: "", website: "https://atharvauniversity.org" },
    certificates: { autoGenerate: false },
  };
  // Hidden from website: kept as ARCHIVED instead of deleting so data/registrations stay intact.
  const data = {
    title,
    description,
    date: new Date(start),
    location: venue,
    capacity: 50,
    // status: "PUBLISHED" as const,
    status: "ARCHIVED" as const,
    eventType: "INDIVIDUAL",
    teamMinSize: 1,
    teamMaxSize: 1,
    details,
    organizerId: user.id,
    categoryId: cat.id,
  };
  await prisma.event.upsert({
    where: { slug },
    update: { ...data, images: { deleteMany: {}, create: { url: banner, isHero: true } } },
    create: { ...data, slug, images: { create: { url: banner, isHero: true } } },
  });
  console.log("ok /events/" + slug);
  process.exit(0);
})();

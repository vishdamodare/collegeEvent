// Idempotent seed/upsert for Swift Student Challenge 2027 | Swift Mumbai Workshop.
// Run: npx tsx prisma/addSwiftStudentChallenge2027.ts
import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { NO_LIMIT, ensureSeedOrganizer, upsertBannerEvent } from "./seedBanner";

const POSTER_FILE =
  "/var/folders/kw/1fgz9xns3d73c4_b3s_2fx1m0000gn/T/TemporaryItems/NSIRD_screencaptureui_BAIpIM/Screenshot 2026-12-27 at 3.40.17 PM.png";

const ORGANIZER_NAME = "Swift Mumbai";
const ORGANIZER_EMAIL = "swiftmumbai@collegeevent.in";
const ORGANIZER_WEBSITE = "https://swiftmumbai.in";
const SLUG = "swift-student-challenge-2027-swift-mumbai";
const TITLE = "Swift Student Challenge 2027 | Swift Mumbai Workshop";
const EXTERNAL_URL = "https://luma.com/eotlat6r";
const LOCATION = "ATLAS SkillTech University, Building 2, BKC51, Mumbai, Maharashtra";
const GOOGLE_MAPS_LINK =
  "https://www.google.com/maps/search/?api=1&query=19.0704095%2C72.8761873&query_place_id=ChIJZ-DLEePJ5zsRBE-icZjIAR4";

const DESCRIPTION = `Have an app idea? Ready to turn it into reality? Join Swift Mumbai for a hands-on workshop designed to help students prepare for Apple's Swift Student Challenge 2027.

Learn SwiftUI, explore app development, build your own prototype and connect with fellow developers and innovators.

Event Details
• Date: 9 January 2027 (Saturday)
• Time: 10:15 AM – 2:30 PM
• Mode: Offline
• Venue: ATLAS SkillTech University, Building 2, BKC51, Mumbai, Maharashtra
• Organiser: Swift Mumbai (${ORGANIZER_WEBSITE})
• Registration Fee: Not specified
• Eligibility: Students interested in app development and Apple's Swift ecosystem
• Registration: Approval Required (${EXTERNAL_URL})

Workshop Highlights
• Understanding Apple's Swift Student Challenge 2027
• Learning how to scope an app idea
• Exploring Apple's official requirements and development guidelines
• Idea sketching and interaction design
• Guided SwiftUI demonstration
• Hands-on app prototyping
• Project demonstrations and peer feedback

Workshop Agenda
• 10:15 AM: Welcome and Challenge Overview
• 11:00 AM: Project Scoping and Apple's Official Requirements
• 11:30 AM: Idea Sketching
• 12:00 PM: Guided SwiftUI Demo
• 12:30 PM: Break
• 1:00 PM: Hands-on Building Session
• 1:45 PM: Demos and Peer Feedback
• 2:15 PM: Q&A and Next Steps

What to Bring
• Mac with Xcode or Swift Playgrounds installed
• Charger
• Your existing app project, if you have one

About Apple's Swift Student Challenge
Apple's Swift Student Challenge is a global initiative that allows students to showcase their creativity and app development skills.
• 2027 Submission Window: 8–28 February 2027

Speaker Opportunities
Swift Mumbai is also looking for speakers who have previous Swift Student Challenge submissions, SwiftUI demos or practical experience building student applications.

Important: Registration is subject to host approval. Participants are encouraged to bring their own Mac with the required development tools installed.

Build something meaningful. Learn something new. Take your first step towards the Apple developer ecosystem!`;

(async () => {
  const category = await prisma.category.findUnique({ where: { slug: "technical" }, select: { id: true } });
  if (!category) throw new Error("Missing category: technical");

  const organizerId = await ensureSeedOrganizer({
    email: ORGANIZER_EMAIL,
    name: ORGANIZER_NAME,
    college: ORGANIZER_NAME,
    department: "iOS & Swift Community",
    position: "Workshop Organisers",
    address: LOCATION,
    website: ORGANIZER_WEBSITE,
  });

  await upsertBannerEvent({
    slug: SLUG,
    title: TITLE,
    description: DESCRIPTION,
    date: new Date("2027-01-09T10:15:00+05:30"),
    location: LOCATION,
    eventType: "INDIVIDUAL",
    teamMinSize: 1,
    teamMaxSize: 1,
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
          "Hands-on SwiftUI & app prototyping workshop by Swift Mumbai at ATLAS SkillTech University, BKC, Mumbai on 9 Jan 2027 (10:15 AM – 2:30 PM) to prepare for Apple's Swift Student Challenge 2027.",
        description: DESCRIPTION,
        tags: ["Swift", "SwiftUI", "Apple", "Swift Student Challenge", "iOS", "Workshop", "Mumbai", "Swift Mumbai"],
        visibility: "PUBLIC",
        isFeatured: false,
      },
      media: { banner: imageUrl },
      rules: {
        eligibility: "Students interested in app development and Apple's Swift ecosystem. Registration is subject to host approval.",
        requirements: "Mac with Xcode or Swift Playgrounds installed, charger, and your existing app project (if you have one).",
        instructions: `Register via Luma (${EXTERNAL_URL}). Registration is subject to host approval. Participants are encouraged to bring their own Mac with Xcode or Swift Playgrounds installed.`,
        prizes: [],
        faqs: [
          {
            question: "What should I bring to the workshop?",
            answer: "Bring a Mac with Xcode or Swift Playgrounds installed, a charger, and your existing app project if you have one.",
          },
          {
            question: "How do I register and is approval required?",
            answer: `Register at ${EXTERNAL_URL}. Registration is subject to host approval (registration fee is not specified).`,
          },
          {
            question: "When is Apple's Swift Student Challenge 2027 submission window?",
            answer: "The 2027 submission window for Apple's Swift Student Challenge is 8–28 February 2027.",
          },
          {
            question: "Are there speaker opportunities?",
            answer:
              "Yes, Swift Mumbai is looking for speakers who have previous Swift Student Challenge submissions, SwiftUI demos, or practical experience building student applications.",
          },
        ],
      },
      venue: {
        venueType: "OFFLINE",
        venueLocation: LOCATION,
        address: LOCATION,
        googleMapsLink: GOOGLE_MAPS_LINK,
      },
      contact: {
        coordinatorName: ORGANIZER_NAME,
        coordinatorEmail: ORGANIZER_EMAIL,
        coordinatorPhone: "",
        website: ORGANIZER_WEBSITE,
      },
      pricing: {
        fee: 0,
        isFree: true,
        payAtVenue: false,
        ticketingEnabled: false,
      },
      schedule: {
        start: new Date("2027-01-09T10:15:00+05:30").toISOString(),
        end: new Date("2027-01-09T14:30:00+05:30").toISOString(),
        registrationCloses: new Date("2027-01-09T10:15:00+05:30").toISOString(),
        timezone: "Asia/Kolkata",
      },
      registration: {
        isTeam: false,
        minTeamSize: 1,
        maxTeamSize: 1,
        maxRegistrations: NO_LIMIT,
        hideSeats: true,
        externalUrl: EXTERNAL_URL,
      },
      certificates: { autoGenerate: false },
    }),
  });

  process.exit(0);
})();

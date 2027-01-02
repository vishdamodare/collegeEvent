// Idempotent seed/upsert for Lakehouse Build Workshop, Mumbai.
// Run: npx tsx prisma/addLakehouseBuildWorkshopMumbai.ts
import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { NO_LIMIT, ensureSeedOrganizer, upsertBannerEvent } from "./seedBanner";

const POSTER_FILE =
  "/var/folders/kw/1fgz9xns3d73c4_b3s_2fx1m0000gn/T/TemporaryItems/NSIRD_screencaptureui_rJEP9g/Screenshot 2026-12-27 at 4.38.01\u202fPM.png";

const ORGANIZER_NAME = "OLake Community Events";
const ORGANIZER_EMAIL = "olake@collegeevent.in";
const ORGANIZER_WEBSITE = "https://github.com/datazip-inc/olake-go";
const SLUG = "lakehouse-build-workshop-mumbai";
const TITLE = "Lakehouse Build Workshop, Mumbai";
const EXTERNAL_URL = "https://luma.com/olake-mumbai";
const LOCATION = "Mumbai, Maharashtra, India";

const DESCRIPTION = `How do you move data from a production database into open table formats that different data engines can query?

Join OLake Community Events, hosted by OLake and Paytm AI, for a hands-on workshop where you'll build a working data lakehouse using a real-world use case.

Get practical experience with Apache Iceberg, database migration, real-time data updates and modern data infrastructure.

What You'll Learn
• Move live Postgres or MySQL databases into Apache Iceberg tables using OLake.
• Understand Change Data Capture (CDC) and see database changes reflected in your lakehouse within seconds.
• Query the same tables using Apache Spark and Trino.
• Scale and compact tables using OLake Fusion.
• Build and explore a working lakehouse on your own laptop.

Who Should Attend?
• Data Engineers
• Backend Developers
• Platform Engineers
• Database Engineers
• Developers working with PostgreSQL, MySQL or MongoDB
• Anyone interested in modern data infrastructure and lakehouse architecture

Workshop Agenda
• 09:00 AM: Gates Open – Check-in, Wi-Fi and Laptop Check
• 10:00 AM: Welcome
• 10:10 AM: Why a Lakehouse? Open Table Formats in 20 Minutes
• 10:30 AM: Hands-on Lab with the OLake Team (Q&A as we go)
• 12:45 PM: Lunch and Networking
• 02:00 PM: Closing

What to Bring
Participants must bring their own laptop.
• Mac, Linux or Windows
• Docker installed
• Minimum 8 GB RAM (16 GB recommended)
• At least 10 GB of free disk space
• Government-issued photo ID for office entry
• Important: Company-provided laptops are not permitted because participants need to install software.

Important Information
• Limited seats available.
• Offline participation only.
• All applications are subject to host approval.
• Applications will be reviewed and confirmations sent by 4 January 2027.
• Confirmed attendees will receive setup instructions by 5 January 2027.
• If you cannot attend, please cancel your registration so someone on the waitlist can get your seat.

Explore the Open-Source Project
• GitHub: ${ORGANIZER_WEBSITE}

Location
• Mumbai, Maharashtra, India (Exact venue address will be shared after registration)

Hosted by: OLake × Paytm AI
Organised by: OLake Community Events
Registration: ${EXTERNAL_URL}`;

(async () => {
  const category = await prisma.category.findUnique({ where: { slug: "technical" }, select: { id: true } });
  if (!category) throw new Error("Missing category: technical");

  const organizerId = await ensureSeedOrganizer({
    email: ORGANIZER_EMAIL,
    name: ORGANIZER_NAME,
    college: "OLake × Paytm AI",
    department: "Data Engineering Community",
    position: "Workshop Organisers",
    address: LOCATION,
    website: ORGANIZER_WEBSITE,
  });

  await upsertBannerEvent({
    slug: SLUG,
    title: TITLE,
    description: DESCRIPTION,
    date: new Date("2027-01-09T09:00:00+05:30"),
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
          "Hands-on data lakehouse workshop hosted by OLake × Paytm AI in Mumbai on 9 Jan 2027 (9:00 AM – 2:00 PM) covering Apache Iceberg, CDC, Spark, Trino & OLake Fusion.",
        description: DESCRIPTION,
        tags: ["Apache Iceberg", "Lakehouse", "CDC", "Apache Spark", "Trino", "OLake", "Paytm AI", "Data Engineering", "Mumbai", "Workshop"],
        visibility: "PUBLIC",
        isFeatured: false,
      },
      media: { banner: imageUrl },
      rules: {
        eligibility:
          "Data Engineers, Backend/Platform/Database Engineers, and developers interested in modern data infrastructure. Offline participation only; subject to host approval.",
        requirements:
          "Personal laptop (Mac, Linux, or Windows; company-provided laptops are not permitted) with Docker installed, min 8 GB RAM (16 GB recommended), 10+ GB free disk space, and government-issued photo ID.",
        instructions: `Register via Luma (${EXTERNAL_URL}). Applications are reviewed with confirmations sent by 4 January 2027 and setup instructions by 5 January 2027.`,
        prizes: [],
        faqs: [
          {
            question: "What are the laptop and system requirements?",
            answer:
              "Bring your own personal laptop (Mac, Linux, or Windows) with Docker installed, minimum 8 GB RAM (16 GB recommended), and at least 10 GB of free disk space. Company-provided laptops are not permitted because participants need to install software.",
          },
          {
            question: "When will confirmations and setup instructions be sent?",
            answer:
              "Applications are subject to host approval. Confirmations will be sent by 4 January 2027, and setup instructions by 5 January 2027.",
          },
          {
            question: "Where is the exact venue in Mumbai?",
            answer: "The exact venue address in Mumbai, Maharashtra will be shared after registration and confirmation.",
          },
          {
            question: "Do I need a government ID?",
            answer: "Yes, a government-issued photo ID is required for office entry.",
          },
        ],
      },
      venue: {
        venueType: "OFFLINE",
        venueLocation: LOCATION,
        address: "Mumbai, Maharashtra, India (exact venue shared after registration)",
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
        start: new Date("2027-01-09T09:00:00+05:30").toISOString(),
        end: new Date("2027-01-09T14:00:00+05:30").toISOString(),
        registrationCloses: new Date("2027-01-04T23:59:59+05:30").toISOString(),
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

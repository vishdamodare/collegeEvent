// Idempotent seed/upsert for Decades Street – A Long Run Mockstock Event | WeBiz 2027 (WeSchool, Mumbai).
// Run: npx tsx prisma/addDecadesStreetWeSchool.ts
import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { NO_LIMIT, upsertBannerEvent } from "./seedBanner";

const POSTER_FILE =
  "/Users/vish/.gemini/antigravity-cli/brain/a116ca73-7b0e-4f31-990a-1fb38788167c/scratch/official-posters/decades-street-wide.png";

const COLLEGE =
  "S. P. Mandali's Prin. L. N. Welingkar Institute of Management Development and Research (WeSchool)";
const ORGANIZER_EMAIL = "weschool@collegeevent.in";
const SLUG = "decades-street-mockstock-webiz-2027-weschool";
const TITLE = "Decades Street – A Long Run Mockstock Event | WeBiz 2027";
const LOCATION =
  "WeSchool, Lakhamsi Napoo Road, Matunga East, Mumbai, Maharashtra – 400019";
const EXTERNAL_URL =
  "https://unstop.com/competitions/decades-street-a-long-run-mockstock-event-webiz-2027-sp-mandalis-prin-l-n-welingkar-institute-of-management-1849620?login_as=candidate";

const SHORT_DESCRIPTION =
  "National inter-college investment simulation by WeSchool as part of WeBiz 2027. ₹60,000 prize pool, teams of 2, free entry. Reg. closes 12 Jan 2027.";

const DESCRIPTION = `Ever wondered what it takes to build wealth across decades of changing market conditions? Here's your chance to test your financial intelligence!

DECADES STREET is a national-level inter-college investment simulation hosted by S.P. Mandali's Prin. L. N. Welingkar Institute of Management Development & Research (WeSchool) as part of WeBiz 2027, where teams navigate market challenges, build investment portfolios and compete for exciting cash prizes.

Event Details:
• Organiser: S.P. Mandali's Prin. L. N. Welingkar Institute of Management Development & Research (WeSchool)
• Fest: WeBiz 2027
• Team Size: 2 Members
• Registration Fee: FREE
• Registration Capacity: 500 Teams (1,000 Participants)
• Eligibility: Undergraduate and postgraduate students from Engineering, Management, Arts, Commerce, Science, Law, Medical and other fields.

Important Dates:
• Registration Opens: 12 December 2026
• Registration Deadline: 12 January 2027
• Financial IQ Challenge: 14–17 January 2027
• Advanced Financial Aptitude Challenge: 21–24 January 2027
• Offline Competition: 11–12 February 2027

Competition Structure:
• Round 1 – Financial IQ Challenge: Test your knowledge of finance, economics and markets.
• Round 2 – Advanced Financial Aptitude: Compete in a higher-level financial assessment.
• Round 3 – Offline Rounds: 150 shortlisted teams compete in investment simulations.
• Round 4 – Semi-Final: Top 60 teams compete for a place in the finale.
• Round 5 – Grand Finale: Top 30 teams battle for the championship!

Rewards & Recognition:
• Prize Pool: ₹60,000 (Winner ₹30,000, Runner-Up ₹20,000, 2nd Runner-Up ₹10,000)
• Winner and runner-up trophies
• Recognition at the WeBiz 2027 Awards Ceremony

Contact:
• Yug Sheth: +91 9833259821
• Gourav Gupta: +91 7869221524
• Email: webiz@welingkar.org

Build your strategy. Beat the market. Make your mark! Find your teammate and register now.`;

(async () => {
  const [category, organizer] = await Promise.all([
    prisma.category.findUnique({ where: { slug: "startup" }, select: { id: true } }),
    prisma.user.findUnique({ where: { email: ORGANIZER_EMAIL }, select: { id: true, email: true } }),
  ]);
  if (!category) throw new Error("Missing category: startup");
  if (!organizer) throw new Error(`Missing organizer (${ORGANIZER_EMAIL}); run add28CompetitionOpportunities.ts first`);

  await prisma.college.upsert({ where: { name: COLLEGE }, update: {}, create: { name: COLLEGE } });

  await upsertBannerEvent({
    slug: SLUG,
    title: TITLE,
    description: DESCRIPTION,
    date: new Date("2027-02-11T09:00:00+05:30"),
    location: LOCATION,
    teamMinSize: 2,
    teamMaxSize: 2,
    organizerId: organizer.id,
    categoryId: category.id,
    posterFile: POSTER_FILE,
    replaceBanner: false,
    buildDetails: (imageUrl) => ({
      basic: {
        title: TITLE,
        slug: SLUG,
        category: category.id,
        shortDescription: SHORT_DESCRIPTION,
        description: DESCRIPTION,
        tags: ["Mockstock", "Finance", "Investment", "WeBiz 2027", "WeSchool", "Mumbai"],
        visibility: "PUBLIC",
        isFeatured: false,
      },
      media: { banner: imageUrl },
      rules: {
        eligibility:
          "Undergraduate and postgraduate students from Engineering, Management, Arts, Commerce, Science, Law, Medical and other fields. Teams of 2 members. Registration capacity: 500 teams (1,000 participants).",
        instructions: `Register free on the official portal by 12 January 2027 (capped at 500 teams / 1,000 participants): ${EXTERNAL_URL}`,
        judgingCriteria: "Portfolio performance across simulated market rounds from Financial IQ through the Grand Finale (Top 30 teams).",
        prizes: [
          { title: "Winner", cashPrize: 30000, goodies: "₹30,000 Cash + Winner Trophy + WeBiz 2027 Recognition" },
          { title: "Runner-Up", cashPrize: 20000, goodies: "₹20,000 Cash + Runner-Up Trophy + WeBiz 2027 Recognition" },
          { title: "2nd Runner-Up", cashPrize: 10000, goodies: "₹10,000 Cash + WeBiz 2027 Recognition" },
        ],
        faqs: [
          {
            question: "What is the competition structure and round schedule?",
            answer:
              "1. Financial IQ Challenge (14–17 Jan 2027). 2. Advanced Financial Aptitude Challenge (21–24 Jan 2027). 3. Offline Rounds (11–12 Feb 2027): 150 shortlisted teams compete in investment simulations. 4. Semi-Final: Top 60 teams compete for a place in the finale. 5. Grand Finale: Top 30 teams battle for the championship.",
          },
          {
            question: "What is the team size and registration cap?",
            answer: "Teams of 2 members. Registration is FREE, closes on 12 January 2027, and is limited to 500 teams (1,000 participants).",
          },
        ],
      },
      venue: {
        venueType: "OFFLINE",
        venueLocation: LOCATION,
        address: LOCATION,
        googleMapsLink: `https://maps.google.com/?q=${encodeURIComponent(LOCATION)}`,
      },
      contact: {
        coordinatorName: "Yug Sheth & Gourav Gupta (WeBiz 2027, WeSchool)",
        coordinatorEmail: "webiz@welingkar.org",
        coordinatorPhone: "+91 9833259821 / +91 7869221524",
        website: EXTERNAL_URL,
      },
      pricing: { fee: 0, isFree: true, payAtVenue: false, ticketingEnabled: false },
      schedule: {
        registrationOpens: new Date("2026-12-12T00:00:00+05:30").toISOString(),
        registrationCloses: new Date("2027-01-12T23:59:00+05:30").toISOString(),
        start: new Date("2027-02-11T09:00:00+05:30").toISOString(),
        end: new Date("2027-02-12T18:00:00+05:30").toISOString(),
        timezone: "Asia/Kolkata",
      },
      registration: {
        isTeam: true,
        minTeamSize: 2,
        maxTeamSize: 2,
        maxRegistrations: NO_LIMIT,
        hideSeats: true,
        externalUrl: EXTERNAL_URL,
      },
      certificates: { autoGenerate: false },
    }),
  });

  process.exit(0);
})();

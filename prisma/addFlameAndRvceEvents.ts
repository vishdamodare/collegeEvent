// Idempotent seed/upsert for FLAME University (Kurukshetra 2027: Inkshetra, Chakravyuh, FLAME MUN'27)
// and RVCE Bengaluru (Sherlock'D CTF by GDG On Campus).
// Run: npx tsx prisma/addFlameAndRvceEvents.ts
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

const ORGANIZERS: Record<"flame" | "rvce", OrgSpec> = {
  flame: {
    college: "FLAME University, Pune",
    email: "flameuniversity@collegeevent.in",
    department: "Kurukshetra 2027 Organizing Committee",
    position: "Student Affairs & Fest Committee",
    address: "Gat No. 1270, Lavale, Off. Pune Bangalore Highway, Pune, Maharashtra",
    website: "https://www.flame.edu.in",
    description:
      "FLAME University, Pune — liberal education university hosting Kurukshetra 2027, its flagship national inter-college fest across writing, strategy, and diplomacy.",
  },
  rvce: {
    college: "R.V. College of Engineering (RVCE), Bengaluru",
    email: "rvce@collegeevent.in",
    department: "Google Developer Groups On Campus, RVCE",
    position: "Technical Club",
    address: "Mysore Road, RV Vidyaniketan Post, Bengaluru, Karnataka – 560059",
    website: "https://www.rvce.edu.in",
    description:
      "Google Developer Groups On Campus at R.V. College of Engineering (RVCE), Bengaluru — hosting cybersecurity, developer, and engineering competitions.",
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

  const [flameOrg, rvceOrg] = await Promise.all([
    ensureOrganizer(ORGANIZERS.flame),
    ensureOrganizer(ORGANIZERS.rvce),
  ]);

  // 1. Inkshetra – Article Writing Competition | FLAME University, Pune
  {
    const slug = "inkshetra-article-writing-kurukshetra-2027-flame-university";
    const title = "Inkshetra – Article Writing Competition | Kurukshetra 2027";
    const externalUrl =
      "https://unstop.com/competitions/inkshetra-article-writing-comeptition-flame-university-pune-1816266";
    const location = "Online · FLAME University, Pune";

    await upsertBannerEvent({
      slug,
      title,
      description: `An exciting opportunity for students passionate about writing, research, critical thinking and expressing their perspectives on contemporary issues! Organised by FLAME University, Pune, Inkshetra is conducted as part of Kurukshetra 2027.

Event Details:
• Organiser: FLAME University, Pune (Kurukshetra 2027)
• Participation: Individual
• Registration Fee: Free
• Article Length: 600–800 words
• Competition Mode: Online
• Eligibility: Undergraduate, Postgraduate, Engineering, Management, Arts, Commerce, Science and other students.

Topics (choose ONE of the five):
• 1. AI, Ethics and the Law: Who Is Accountable When Artificial Intelligence Goes Wrong?
• 2. Gen Z Rising: Democratic Participation and the Right to Dissent in Contemporary India.
• 3. Does Art Imitate Life? Or Does Life Imitate Art?
• 4. How Do I Remain Original in a World That Can Generate Anything?
• 5. Contemporary Issues in Marketing a Brand versus a Newly Launched Product or Service.

Important Dates:
• Registration Deadline: 8 January 2027
• Result Declaration: On or before 24 January 2027

Important Guidelines:
• Articles must be original and well-researched (600–800 words).
• Plagiarism above 20% leads to disqualification.
• AI-generated content above 20% leads to disqualification.
• Proper citations must be provided for external sources.`,
      date: new Date("2027-01-08T09:00:00+05:30"),
      location,
      eventType: "INDIVIDUAL",
      teamMinSize: 1,
      teamMaxSize: 1,
      organizerId: flameOrg.id,
      categoryId: catId("cultural"),
      posterFile: `${ARTIFACT_DIR}/inkshetra_1797514390593.jpg`,
      replaceBanner: true,
      buildDetails: (imageUrl) => ({
        basic: {
          title,
          slug,
          category: catId("cultural"),
          shortDescription:
            "National online article writing competition by FLAME University, Pune (Kurukshetra 2027). ₹10,000 prize pool, individual entry, free registration. Deadline: 8 Jan 2027.",
          description: "",
          tags: ["Article Writing", "Literature", "Kurukshetra 2027", "FLAME University", "Pune", "Online"],
          visibility: "PUBLIC",
          isFeatured: false,
        },
        media: { banner: imageUrl },
        rules: {
          eligibility:
            "Undergraduate, Postgraduate, Engineering, Management, Arts, Commerce, Science and other students. Individual participation.",
          requirements: "Article length: 600–800 words. Proper citations must be provided for external sources.",
          instructions: `Choose one of the five official topics and submit before 8 January 2027 on Unstop: ${externalUrl}`,
          codeOfConduct:
            "Articles must be original and well-researched. Plagiarism above 20% or AI-generated content above 20% leads to disqualification.",
          prizes: [
            { title: "First Prize", cashPrize: 5000, goodies: "₹5,000 + Certificate" },
            { title: "Second Prize", cashPrize: 3000, goodies: "₹3,000 + Certificate" },
            { title: "Third Prize", cashPrize: 2000, goodies: "₹2,000 + Certificate" },
          ],
          faqs: [
            {
              question: "What are the five article topics?",
              answer:
                "1) AI, Ethics and the Law: Who Is Accountable When Artificial Intelligence Goes Wrong? 2) Gen Z Rising: Democratic Participation and the Right to Dissent in Contemporary India. 3) Does Art Imitate Life? Or Does Life Imitate Art? 4) How Do I Remain Original in a World That Can Generate Anything? 5) Contemporary Issues in Marketing a Brand versus a Newly Launched Product or Service.",
            },
            {
              question: "When are results declared?",
              answer: "On or before 24 January 2027.",
            },
          ],
        },
        venue: {
          venueType: "ONLINE",
          venueLocation: location,
          address: ORGANIZERS.flame.address,
          platform: "Unstop",
        },
        contact: {
          coordinatorName: "Kurukshetra 2027 Team, FLAME University",
          coordinatorEmail: flameOrg.email,
          coordinatorPhone: "",
          website: externalUrl,
        },
        pricing: { fee: 0, isFree: true, payAtVenue: false, ticketingEnabled: false },
        schedule: {
          registrationOpens: new Date("2026-12-01T00:00:00+05:30").toISOString(),
          registrationCloses: new Date("2027-01-08T23:59:00+05:30").toISOString(),
          start: new Date("2027-01-08T09:00:00+05:30").toISOString(),
          end: new Date("2027-01-24T23:59:00+05:30").toISOString(),
          timezone: "Asia/Kolkata",
        },
        registration: {
          isTeam: false,
          minTeamSize: 1,
          maxTeamSize: 1,
          maxRegistrations: NO_LIMIT,
          hideSeats: true,
          externalUrl,
        },
        certificates: { autoGenerate: false },
      }),
    });
  }

  // 2. Sherlock'D – Detective-Themed CTF Challenge | RVCE, Bengaluru
  {
    const slug = "sherlockd-ctf-challenge-rvce-bengaluru";
    const title = "Sherlock'D – Detective Capture The Flag (CTF) Challenge";
    const externalUrl =
      "https://unstop.com/hackathons/sherlockd-a-detective-themed-capture-the-flag-challenge-rv-college-of-engineering-rvce-bangalore-1847407";
    const location = "R.V. College of Engineering (RVCE), Bengaluru";

    await upsertBannerEvent({
      slug,
      title,
      description: `An exciting opportunity for students interested in Cybersecurity, Ethical Hacking, Digital Forensics and problem-solving! Organised by Google Developer Groups On Campus at R.V. College of Engineering (RVCE), Bengaluru, Sherlock'D is a mystery-themed Capture The Flag (CTF) challenge where participants uncover digital clues and crack complex puzzles.

Event Details:
• Organiser: Google Developer Groups On Campus, R.V. College of Engineering (RVCE), Bengaluru
• Team Size: 1–3 members (inter-college and inter-specialisation teams allowed)
• Registration Fee: Free for online qualifiers (₹400 offline finale fee for qualified teams)
• Eligibility: Open to all
• Competition Mode: Online qualifiers followed by offline finals

Challenge Categories:
• Cryptography
• Web Exploitation
• OSINT
• Digital Forensics
• Reverse Engineering
• Computer Vision
• Binary Exploitation & more

Important Dates:
• Registration Deadline: 18 December 2026, 11:59 PM
• Online Qualifier: 20 December 2026
• Offline Finals: 30 January 2027 (at RVCE, Bengaluru)

Important Information:
• Top 50 teams from the online qualifier advance to the offline finals.
• Qualified teams must pay ₹400 as the offline finale registration fee.
• Basic knowledge of cybersecurity, networking and computer systems is recommended.
• Exciting cash prizes and rewards for winning teams (to be announced by organisers).`,
      date: new Date("2026-12-20T09:00:00+05:30"),
      location,
      eventType: "TEAM",
      teamMinSize: 1,
      teamMaxSize: 3,
      organizerId: rvceOrg.id,
      categoryId: catId("hackathons"),
      posterFile: `${ARTIFACT_DIR}/sherlockd_1797514398125.jpg`,
      replaceBanner: true,
      buildDetails: (imageUrl) => ({
        basic: {
          title,
          slug,
          category: catId("hackathons"),
          shortDescription:
            "Detective-themed Capture The Flag (CTF) challenge by GDG On Campus, RVCE Bengaluru. Teams of 1–3, free online qualifiers (20 Dec 2026), offline finals (30 Jan 2027). Deadline: 18 Dec 2026.",
          description: "",
          tags: ["CTF", "Cybersecurity", "Ethical Hacking", "GDG On Campus", "RVCE", "Bengaluru"],
          visibility: "PUBLIC",
          isFeatured: false,
        },
        media: { banner: imageUrl },
        rules: {
          eligibility:
            "Open to all students. Teams of 1–3 members; inter-college and inter-specialisation teams are allowed.",
          requirements: "Basic knowledge of cybersecurity, networking and computer systems is recommended.",
          instructions: `Register free for online qualifiers before 18 December 2026, 11:59 PM IST on Unstop: ${externalUrl}. Top 50 teams qualify for offline finals (₹400 finale registration fee for shortlisted teams).`,
          prizes: [
            {
              title: "Winning Teams",
              goodies: "Exciting cash prizes and rewards (details to be announced by the organisers)",
            },
          ],
          faqs: [
            {
              question: "What is the format and schedule?",
              answer:
                "Registration closes on 18 December 2026 at 11:59 PM. Online Qualifiers take place on 20 December 2026. The top 50 teams advance to the Offline Finals on 30 January 2027 at R.V. College of Engineering, Bengaluru.",
            },
            {
              question: "Is there any registration fee?",
              answer:
                "Online qualifiers are free. Qualified teams advancing to the offline finals must pay ₹400 as the offline finale registration fee.",
            },
          ],
        },
        venue: {
          venueType: "HYBRID",
          venueLocation: location,
          address: ORGANIZERS.rvce.address,
          googleMapsLink: `https://maps.google.com/?q=${encodeURIComponent(location)}`,
          platform: "Unstop (Online Qualifiers) + RVCE Campus (Finals)",
        },
        contact: {
          coordinatorName: "GDG On Campus, RVCE Bengaluru",
          coordinatorEmail: rvceOrg.email,
          coordinatorPhone: "",
          website: externalUrl,
        },
        pricing: { fee: 0, isFree: true, payAtVenue: false, ticketingEnabled: false },
        schedule: {
          registrationOpens: new Date("2026-12-01T00:00:00+05:30").toISOString(),
          registrationCloses: new Date("2026-12-18T23:59:00+05:30").toISOString(),
          start: new Date("2026-12-20T09:00:00+05:30").toISOString(),
          end: new Date("2027-01-30T18:00:00+05:30").toISOString(),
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

  // 3. Chakravyuh – National Strategy Case Competition | FLAME University, Pune
  {
    const slug = "chakravyuh-national-strategy-case-competition-flame-university";
    const title = "Chakravyuh – National Strategy Case Competition | Kurukshetra 2027";
    const externalUrl =
      "https://unstop.com/competitions/chakravyuh-national-strategy-case-competition-flame-university-pune-1816502";
    const location = "FLAME University, Pune (Hybrid)";

    await upsertBannerEvent({
      slug,
      title,
      description: `An exciting opportunity for students interested in Business Strategy, Management, Critical Thinking and solving real-world business challenges! Organised by FLAME University, Pune, Chakravyuh is a national-level case competition conducted as part of Kurukshetra 2027, the university's flagship annual fest.

Event Details:
• Organiser: FLAME University, Pune (Kurukshetra 2027)
• Team Size: Exactly 2 members (both members must register individually)
• Registration Fee: Free
• Competition Mode: Hybrid (Online + Offline)
• Eligibility: Open to undergraduate and postgraduate students enrolled in recognised colleges and universities across India.

Competition Format:
• Round 1 – Online Quiz: A timed assessment covering business awareness, current affairs and logical reasoning.
• Round 2 – Case Study Submission: Shortlisted teams analyse a business case and submit a PPT/PDF solution with a maximum of 3 content slides.
• Round 3 – Grand Finale: Finalist teams present their solutions before a panel of industry experts at FLAME University, Pune.

Important Dates:
• Registration Deadline: 22 December 2026
• Round 1: 23–24 December 2026
• Round 2 Submission: 30 December 2026
• Finalist Announcement: On or before 6 January 2027
• Grand Finale: 23 January 2027

Important Guidelines:
• Participation is strictly in teams of 2, and both members must register individually.
• Case study submissions must be original; plagiarism or AI-generated content above 20% can lead to disqualification.
• Students from Maharashtra must attend the Grand Finale in person at FLAME University, Pune.`,
      date: new Date("2026-12-23T09:00:00+05:30"),
      location,
      eventType: "TEAM",
      teamMinSize: 2,
      teamMaxSize: 2,
      organizerId: flameOrg.id,
      categoryId: catId("startup"),
      posterFile: `${ARTIFACT_DIR}/chakravyuh_banner_1797514396362.jpg`,
      replaceBanner: true,
      buildDetails: (imageUrl) => ({
        basic: {
          title,
          slug,
          category: catId("startup"),
          shortDescription:
            "National strategy case competition by FLAME University, Pune (Kurukshetra 2027). ₹30,000 prize pool, teams of 2, free entry. Deadline: 22 Dec 2026.",
          description: "",
          tags: ["Strategy", "Case Competition", "Management", "Kurukshetra 2027", "FLAME University", "Pune"],
          visibility: "PUBLIC",
          isFeatured: false,
        },
        media: { banner: imageUrl },
        rules: {
          eligibility:
            "Open to undergraduate and postgraduate students enrolled in recognised colleges and universities across India. Strictly teams of 2 members.",
          requirements: "Round 2 PPT/PDF solution limited to a maximum of 3 content slides.",
          instructions: `Both team members must register individually on Unstop before 22 December 2026: ${externalUrl}. Students from Maharashtra must attend the finale in person.`,
          codeOfConduct:
            "Case study submissions must be original. Plagiarism or AI-generated content above 20% can lead to disqualification.",
          prizes: [
            { title: "First Prize", cashPrize: 15000, goodies: "₹15,000 + Certificate" },
            { title: "Second Prize", cashPrize: 10000, goodies: "₹10,000 + Certificate" },
            { title: "Third Prize", cashPrize: 5000, goodies: "₹5,000 + Certificate" },
          ],
          faqs: [
            {
              question: "What is the round-by-round schedule?",
              answer:
                "Registration closes 22 Dec 2026. Round 1 Online Quiz: 23–24 Dec 2026. Round 2 Case Submission (max 3 content slides): 30 Dec 2026. Finalist announcement: on or before 6 Jan 2027. Grand Finale: 23 Jan 2027 at FLAME University, Pune.",
            },
            {
              question: "Do Maharashtra finalists need to attend offline?",
              answer: "Yes, students from Maharashtra must attend the Grand Finale in person at FLAME University, Pune.",
            },
          ],
        },
        venue: {
          venueType: "HYBRID",
          venueLocation: location,
          address: ORGANIZERS.flame.address,
          googleMapsLink: `https://maps.google.com/?q=${encodeURIComponent("FLAME University, Pune")}`,
          platform: "Unstop (Rounds 1 & 2) + FLAME University Campus (Finale)",
        },
        contact: {
          coordinatorName: "Kurukshetra 2027 Team, FLAME University",
          coordinatorEmail: flameOrg.email,
          coordinatorPhone: "",
          website: externalUrl,
        },
        pricing: { fee: 0, isFree: true, payAtVenue: false, ticketingEnabled: false },
        schedule: {
          registrationOpens: new Date("2026-12-01T00:00:00+05:30").toISOString(),
          registrationCloses: new Date("2026-12-22T23:59:00+05:30").toISOString(),
          start: new Date("2026-12-23T09:00:00+05:30").toISOString(),
          end: new Date("2027-01-23T18:00:00+05:30").toISOString(),
          timezone: "Asia/Kolkata",
        },
        registration: {
          isTeam: true,
          minTeamSize: 2,
          maxTeamSize: 2,
          maxRegistrations: NO_LIMIT,
          hideSeats: true,
          externalUrl,
        },
        certificates: { autoGenerate: false },
      }),
    });
  }

  // 4. FLAME MUN'27 – Model United Nations | FLAME University, Pune
  {
    const slug = "flame-mun-27-kurukshetra-2027-flame-university";
    const title = "FLAME MUN'27 – Model United Nations | Kurukshetra 2027";
    const externalUrl =
      "https://unstop.com/competitions/flame-mun27-flame-kurukshetra-2027-flame-university-pune-1841045";
    const location = "FLAME University, Pune";

    await upsertBannerEvent({
      slug,
      title,
      description: `An exciting opportunity for students interested in International Relations, Diplomacy, Global Affairs, Human Rights and Public Speaking! Organised by FLAME University, Pune as part of Kurukshetra 2027, FLAME MUN'27 offers participants an opportunity to experience the workings of the United Nations through diplomatic discussions, negotiations and policy debates.

Event Details:
• Organiser: FLAME University, Pune (Kurukshetra 2027)
• Participation: Individual
• Committee: United Nations Human Rights Council (UNHRC)
• Registration Fee: Check the official registration page
• Eligibility: School, Undergraduate, Postgraduate, Engineering, Management, Arts, Commerce, Science and Law students.

Committee Agenda:
The Role of the Council in Transitional Justice and Repatriation in Post-Conflict Situations, with Special Emphasis on African Countries. Delegates will represent assigned countries, engage in diplomatic discussions, debate international human rights issues and negotiate solutions for rebuilding societies affected by conflict.

Important Dates:
• Registration Deadline: 11 January 2027
• Event Dates: 16–17 January 2027

Important Guidelines:
• Delegates must represent the official position of their assigned country.
• Professional and respectful conduct is expected throughout the simulation.
• Participants must follow parliamentary procedures and committee guidelines.`,
      date: new Date("2027-01-16T09:00:00+05:30"),
      location,
      eventType: "INDIVIDUAL",
      teamMinSize: 1,
      teamMaxSize: 1,
      organizerId: flameOrg.id,
      categoryId: catId("cultural"),
      posterFile: `${ARTIFACT_DIR}/flame_mun_27_1797514394986.jpg`,
      replaceBanner: true,
      buildDetails: (imageUrl) => ({
        basic: {
          title,
          slug,
          category: catId("cultural"),
          shortDescription:
            "Model United Nations (UNHRC) at FLAME University, Pune (Kurukshetra 2027), 16–17 Jan 2027. Prizes for Best Delegate & High Commendation. Reg. closes 11 Jan 2027.",
          description: "",
          tags: ["Model UN", "MUN", "UNHRC", "Diplomacy", "Kurukshetra 2027", "FLAME University", "Pune"],
          visibility: "PUBLIC",
          isFeatured: false,
        },
        media: { banner: imageUrl },
        rules: {
          eligibility:
            "School, Undergraduate, Postgraduate, Engineering, Management, Arts, Commerce, Science and Law students. Individual delegate participation.",
          instructions: `Register on the official Unstop portal before 11 January 2027 (check registration page for applicable delegate fee): ${externalUrl}`,
          codeOfConduct:
            "Delegates must represent the official position of their assigned country, maintain professional and respectful conduct, and follow parliamentary procedures and committee guidelines.",
          prizes: [
            { title: "Best Delegate", cashPrize: 3500, goodies: "₹3,500 + Certificate" },
            { title: "High Commendation", cashPrize: 2500, goodies: "₹2,500 + Certificate" },
          ],
          faqs: [
            {
              question: "What is the committee and agenda?",
              answer:
                "Committee: United Nations Human Rights Council (UNHRC). Agenda: The Role of the Council in Transitional Justice and Repatriation in Post-Conflict Situations, with Special Emphasis on African Countries.",
            },
            {
              question: "What are the event dates and registration deadline?",
              answer:
                "Registration closes on 11 January 2027. The MUN takes place on 16–17 January 2027 at FLAME University, Pune.",
            },
          ],
        },
        venue: {
          venueType: "OFFLINE",
          venueLocation: location,
          address: ORGANIZERS.flame.address,
          googleMapsLink: `https://maps.google.com/?q=${encodeURIComponent(location)}`,
        },
        contact: {
          coordinatorName: "Kurukshetra 2027 MUN Secretariat, FLAME University",
          coordinatorEmail: flameOrg.email,
          coordinatorPhone: "",
          website: externalUrl,
        },
        pricing: { fee: 0, isFree: true, payAtVenue: false, ticketingEnabled: false },
        schedule: {
          registrationOpens: new Date("2026-12-01T00:00:00+05:30").toISOString(),
          registrationCloses: new Date("2027-01-11T23:59:00+05:30").toISOString(),
          start: new Date("2027-01-16T09:00:00+05:30").toISOString(),
          end: new Date("2027-01-17T18:00:00+05:30").toISOString(),
          timezone: "Asia/Kolkata",
        },
        registration: {
          isTeam: false,
          minTeamSize: 1,
          maxTeamSize: 1,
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

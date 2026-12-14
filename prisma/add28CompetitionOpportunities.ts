// Idempotent seed/upsert for all 28 Mumbai, Pune & Bengaluru 2026-2027 competition opportunities + 11 host colleges.
// Uploads local/fetched event posters to Neon Object Storage S3 and attaches them as hero EventImages.
// Run: npx tsx prisma/add28CompetitionOpportunities.ts
import "dotenv/config";
import { existsSync, readFileSync } from "fs";
import path from "path";
import { randomBytes, randomUUID } from "crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { prisma } from "../src/lib/prisma";
import { auth } from "../src/lib/auth";

const NO_LIMIT = 1_000_000;
const ARTIFACT_ROOT =
  "/Users/vish/.gemini/antigravity-cli/brain/a116ca73-7b0e-4f31-990a-1fb38788167c";
const OFFICIAL_DIR = path.join(ARTIFACT_ROOT, "scratch/official-posters");
const POSTER_DIR = path.join(ARTIFACT_ROOT, "scratch/posters");

interface CollegeOrganizerSeed {
  college: string;
  email: string;
  address: string;
  website: string;
  description: string;
}

interface CompetitionSeed {
  slug: string;
  title: string;
  college: string;
  organizerEmail: string;
  location: string;
  categorySlug: string;
  start: string;
  end: string;
  team?: [number, number];
  isFree: boolean;
  fee: number;
  externalUrl: string;
  posterFile: string;
  shortDescription: string;
  description: string;
  eligibility: string;
  tags: string[];
  prizes?: { title: string; cashPrize?: number; goodies?: string }[];
}

const COLLEGES: CollegeOrganizerSeed[] = [
  {
    college: "M.H. Saboo Siddik College of Engineering",
    email: "mhssce@collegeevent.in",
    address: "Byculla, Mumbai, Maharashtra",
    website: "https://www.mhssce.ac.in",
    description:
      "M.H. Saboo Siddik College of Engineering (MHSSCE), Byculla, Mumbai — affiliated with the University of Mumbai, hosting hackathons and engineering competitions.",
  },
  {
    college: "Vasantdada Patil Pratishthan's College of Engineering and Visual Arts",
    email: "vppcoe@collegeevent.in",
    address: "Sion, Mumbai, Maharashtra",
    website: "https://pvppcoe.ac.in",
    description:
      "Vasantdada Patil Pratishthan's College of Engineering and Visual Arts (VPPCOE-VA), Sion, Mumbai — home to national and international hackathons.",
  },
  {
    college: "Bharati Vidyapeeth (Deemed University), Department of Management Studies",
    email: "bvdu@collegeevent.in",
    address: "Kharghar, Navi Mumbai, Maharashtra",
    website: "https://bvcoenm.edu.in",
    description:
      "Bharati Vidyapeeth (Deemed University), Department of Management Studies — hosting innovation challenges and student technology events.",
  },
  {
    college:
      "S. P. Mandali's Prin. L. N. Welingkar Institute of Management Development and Research (WeSchool)",
    email: "weschool@collegeevent.in",
    address: "Matunga, Mumbai, Maharashtra",
    website: "https://www.welingkar.org",
    description:
      "Prin. L. N. Welingkar Institute of Management Development and Research (WeSchool), Matunga, Mumbai — management, innovation and web-tech competitions.",
  },
  {
    college: "Burhani College",
    email: "burhani@collegeevent.in",
    address: "Mazgaon, Mumbai, Maharashtra",
    website: "https://burhanicollege.edu.in",
    description:
      "Burhani College (Autonomous), Mazgaon, Mumbai — hosting technical fests, coding competitions and student activities.",
  },
  {
    college: "MIT World Peace University, Pune",
    email: "mitwpu@collegeevent.in",
    address: "Kothrud, Pune, Maharashtra",
    website: "https://mitwpu.edu.in",
    description:
      "Dr. Vishwanath Karad MIT World Peace University (MIT-WPU), Kothrud, Pune — national project expos, hackathons and engineering festivals.",
  },
  {
    college: "Pune Institute of Computer Technology (PICT)",
    email: "pict@collegeevent.in",
    address: "Dhankawadi, Pune, Maharashtra",
    website: "https://pict.edu",
    description:
      "Pune Institute of Computer Technology (PICT), Dhankawadi, Pune — renowned engineering institution hosting international hackathons and coding competitions.",
  },
  {
    college: "JAIN University, Faculty of Engineering and Technology, Bengaluru",
    email: "jain@collegeevent.in",
    address: "Kanakapura Road, Bengaluru, Karnataka",
    website: "https://set.jainuniversity.ac.in",
    description:
      "JAIN (Deemed-to-be University), Faculty of Engineering and Technology (FET), Bengaluru — national-level hackathons and engineering competitions.",
  },
  {
    college: "Amrita School of Engineering, Bengaluru",
    email: "amritablr@collegeevent.in",
    address: "Kasavanahalli, Bengaluru, Karnataka",
    website: "https://www.amrita.edu/campus/bengaluru/",
    description:
      "Amrita School of Engineering, Amrita Vishwa Vidyapeetham, Bengaluru — technology festivals, neural chronicles and inter-college competitions.",
  },
  {
    college: "CHRIST (Deemed to be University), Yeshwanthpur, Bengaluru",
    email: "christblr@collegeevent.in",
    address: "Yeshwanthpur, Bengaluru, Karnataka",
    website: "https://byc.christuniversity.in",
    description:
      "CHRIST (Deemed to be University), Yeshwanthpur Campus, Bengaluru — cultural festivals, student competitions and inter-collegiate events.",
  },
  {
    college: "Devnovate, Bengaluru",
    email: "devnovate@collegeevent.in",
    address: "Bengaluru, Karnataka",
    website: "https://devnovate.co",
    description:
      "Devnovate, Bengaluru — developer community and hackathon platform organizing builder challenges across Bengaluru.",
  },
];

const NEW_EVENTS: CompetitionSeed[] = [
  {
    slug: "webathon-3-0-mhssce",
    title: "Webathon 3.0 – M.H. Saboo Siddik College of Engineering",
    college: "M.H. Saboo Siddik College of Engineering",
    organizerEmail: "mhssce@collegeevent.in",
    location: "M.H. Saboo Siddik College of Engineering, Byculla, Mumbai",
    categorySlug: "hackathons",
    start: "2027-01-21T09:00:00+05:30",
    end: "2027-01-21T18:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl:
      "https://unstop.com/hackathons/webathon-30-mh-saboo-siddik-college-of-engineering-1842576",
    posterFile: path.join(OFFICIAL_DIR, "webathon.bin"),
    shortDescription:
      "Web development hackathon at M.H. Saboo Siddik College of Engineering, Mumbai. Final Event: Jan 21, 2027.",
    description: `WEBATHON 3.0 – M.H. SABOO SIDDIK COLLEGE OF ENGINEERING

Interested in web development and building innovative digital solutions? Showcase your development skills!

The Challenge:
• Participate in a web development hackathon.
• Build innovative web-based solutions.
• Showcase your technical and problem-solving skills.

Prize Pool: To be confirmed.
Team Size: To be confirmed.
Eligibility: Check the official registration page.
Final Event: January 21, 2027.
Organised by: M.H. Saboo Siddik College of Engineering, Mumbai.

Register Now: https://unstop.com/hackathons/webathon-30-mh-saboo-siddik-college-of-engineering-1842576`,
    eligibility: "Check the official registration page. Team size and prize pool to be confirmed.",
    tags: ["Hackathon", "Web Development", "Mumbai"],
  },
  {
    slug: "realms-2-0-national-xr-hackathon",
    title: "Realms 2.0 – National XR Hackathon",
    college: "K. J. Somaiya School of Engineering",
    organizerEmail: "kjsse@collegeevent.in",
    location: "K. J. Somaiya School of Engineering, Vidyavihar, Mumbai",
    categorySlug: "hackathons",
    start: "2027-01-17T09:00:00+05:30",
    end: "2027-01-18T18:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl:
      "https://unstop.com/hackathons/realms-20-national-xr-hackathon-kj-somaiya-college-of-science-commerce-mumbai-maharashtra-1844916",
    posterFile: path.join(OFFICIAL_DIR, "realms.bin"),
    shortDescription:
      "National Extended Reality & VR hackathon at K. J. Somaiya School of Engineering, Mumbai. Jan 17–18, 2027.",
    description: `REALMS 2.0 – NATIONAL XR HACKATHON

Interested in Extended Reality, Virtual Reality and immersive technologies? Here's your chance to innovate!

The Challenge:
• Explore Extended Reality technologies.
• Develop innovative XR solutions.
• Showcase your creativity and technical abilities.
• Solve real-world challenges through immersive technology.

Prize Pool: To be announced.
Team Size: To be confirmed.
Event Dates: January 17–18, 2027.
Organised by: K. J. Somaiya School of Engineering, Mumbai.

Register Now: https://unstop.com/hackathons/realms-20-national-xr-hackathon-kj-somaiya-college-of-science-commerce-mumbai-maharashtra-1844916`,
    eligibility: "Check the official registration page. Team size and prize pool to be confirmed.",
    tags: ["XR", "VR", "Hackathon", "Mumbai"],
  },
  {
    slug: "quasar-5-0-36-hour-international-hackathon",
    title: "Quasar 5.0 – 36-Hour International Hackathon",
    college: "Vasantdada Patil Pratishthan's College of Engineering and Visual Arts",
    organizerEmail: "vppcoe@collegeevent.in",
    location:
      "Vasantdada Patil Pratishthan's College of Engineering and Visual Arts, Sion, Mumbai",
    categorySlug: "hackathons",
    start: "2027-01-23T09:00:00+05:30",
    end: "2027-01-24T21:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl:
      "https://unstop.com/hackathons/quasar-50-36-hour-international-hackathon-vasantdada-patil-pratishthans-college-of-engineering-and-visual-art-1772406",
    posterFile: path.join(OFFICIAL_DIR, "quasar.bin"),
    shortDescription:
      "36-hour international hackathon at VPPCOE-VA, Sion, Mumbai. Jan 23–24, 2027.",
    description: `QUASAR 5.0 – 36-HOUR INTERNATIONAL HACKATHON

Are you ready for 36 hours of innovation, coding and problem-solving?

The Challenge:
• Build innovative technology solutions.
• Work collaboratively under time constraints.
• Solve real-world problems.
• Present your project to the judging panel.

Prize Pool: To be announced.
Team Size: To be confirmed.
Event Dates: January 23–24, 2027.
Organised by: Vasantdada Patil Pratishthan's College of Engineering and Visual Arts, Mumbai.

Register Now: https://unstop.com/hackathons/quasar-50-36-hour-international-hackathon-vasantdada-patil-pratishthans-college-of-engineering-and-visual-art-1772406`,
    eligibility: "Check the official registration page. Team size and prize pool to be confirmed.",
    tags: ["Hackathon", "International", "36-Hour", "Mumbai"],
  },
  {
    slug: "hacknova-27-2-0-bharati-vidyapeeth",
    title: "HackNova '27 2.0",
    college: "Bharati Vidyapeeth (Deemed University), Department of Management Studies",
    organizerEmail: "bvdu@collegeevent.in",
    location:
      "Bharati Vidyapeeth (Deemed University), Department of Management Studies, Navi Mumbai",
    categorySlug: "hackathons",
    start: "2027-01-16T09:00:00+05:30",
    end: "2027-02-07T18:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl:
      "https://unstop.com/hackathons/hacknova27-20-bharati-vidyapeeth-deemed-to-be-university-1772235",
    posterFile: path.join(OFFICIAL_DIR, "hacknova.bin"),
    shortDescription:
      "Tech innovation hackathon hosted by Bharati Vidyapeeth (Deemed University). Jan 16 – Feb 7, 2027.",
    description: `HACKNOVA '27 2.0

Have an innovative idea? Turn it into reality at HackNova '27!

The Challenge:
• Develop innovative solutions.
• Demonstrate your problem-solving abilities.
• Collaborate with fellow innovators.
• Compete with talented participants.

Prize Pool: To be confirmed.
Team Size: To be confirmed.
Event Period: January 16 – February 7, 2027.
Organised by: Bharati Vidyapeeth (Deemed University), Department of Management Studies.

Register Now: https://unstop.com/hackathons/hacknova27-20-bharati-vidyapeeth-deemed-to-be-university-1772235`,
    eligibility: "Check the official registration page. Team size and prize pool to be confirmed.",
    tags: ["Hackathon", "Innovation", "Mumbai"],
  },
  {
    slug: "we4tech-6-5-webiz-2027-weschool",
    title: "WE4TECH 6.5 – Webiz 2027",
    college:
      "S. P. Mandali's Prin. L. N. Welingkar Institute of Management Development and Research (WeSchool)",
    organizerEmail: "weschool@collegeevent.in",
    location: "WeSchool, Matunga, Mumbai",
    categorySlug: "technical",
    start: "2027-02-12T09:00:00+05:30",
    end: "2027-02-12T18:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl:
      "https://unstop.com/hackathons/we4tech-65-webiz-2027-sp-mandalis-prin-l-n-welingkar-institute-of-management-development-research-mumbai-wesc-1849632",
    posterFile: path.join(POSTER_DIR, "we4tech-6-5.png"),
    shortDescription:
      "Web development & digital innovation competition at WeSchool, Mumbai. Schedule & prizes TBA on official page.",
    description: `WE4TECH 6.5 – WEBIZ 2027

Interested in technology, web development and digital innovation? Get ready for WE4TECH 6.5!

The Challenge:
• Showcase your technology skills.
• Participate in web-focused competitions.
• Develop innovative solutions.
• Compete with students from other institutions.

Prize Pool: To be announced.
Team Size: To be confirmed.
Organised by: S. P. Mandali's Prin. L. N. Welingkar Institute of Management Development and Research (WeSchool), Mumbai.

Check the official registration page for final schedule and eligibility: https://unstop.com/hackathons/we4tech-65-webiz-2027-sp-mandalis-prin-l-n-welingkar-institute-of-management-development-research-mumbai-wesc-1849632`,
    eligibility: "Check the official registration page for rules, schedule, and team size.",
    tags: ["Web", "Digital Innovation", "Technical", "Mumbai"],
  },
  {
    slug: "agri-tech-hackathon-2027-kj-somaiya",
    title: "Agri-Tech Hackathon 2027",
    college: "K. J. Somaiya School of Engineering",
    organizerEmail: "kjsse@collegeevent.in",
    location: "K. J. Somaiya School of Engineering, Vidyavihar, Mumbai",
    categorySlug: "hackathons",
    start: "2027-01-29T09:00:00+05:30",
    end: "2027-01-30T09:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl:
      "https://unstop.com/hackathons/agri-tech-hackathon-2027-24-hours-to-hack-the-harvest-k-j-somaiya-college-of-engineering-kjsce-vidyavihar-1792152",
    posterFile: path.join(POSTER_DIR, "agri-tech-2027.png"),
    shortDescription:
      "24 hours to hack the harvest — Agri-Tech innovation hackathon at K. J. Somaiya School of Engineering, Mumbai.",
    description: `AGRI-TECH HACKATHON 2027

Interested in agriculture, technology and innovation? Build solutions for the future of agriculture!

The Challenge:
• Explore technology-driven agricultural solutions.
• Develop innovative Agri-Tech ideas.
• Address challenges in the agricultural sector.
• Collaborate with fellow innovators.

Prize Pool: To be confirmed.
Team Size: To be confirmed.
Organised by: K. J. Somaiya School of Engineering, Mumbai.

Check the official registration page for final schedule and eligibility: https://unstop.com/hackathons/agri-tech-hackathon-2027-24-hours-to-hack-the-harvest-k-j-somaiya-college-of-engineering-kjsce-vidyavihar-1792152`,
    eligibility: "Check the official registration page for rules, schedule, and team size.",
    tags: ["Agri-Tech", "Hackathon", "Sustainability", "Mumbai"],
  },
  {
    slug: "technova-2027-burhani-college",
    title: "Technova 2027",
    college: "Burhani College",
    organizerEmail: "burhani@collegeevent.in",
    location: "Burhani College, Mazgaon, Mumbai",
    categorySlug: "technical",
    start: "2027-01-09T09:00:00+05:30",
    end: "2027-01-09T18:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl: "https://unstop.com/hackathons/technova-2027-burhani-college-mumbai-1786992",
    posterFile: path.join(POSTER_DIR, "technova-2027.png"),
    shortDescription:
      "Technical competitions and student innovation challenge at Burhani College, Mumbai. Event Date: Jan 9, 2027.",
    description: `TECHNOVA 2027

Ready to showcase your technical knowledge and creativity? Participate in Technova 2027!

The Challenge:
• Participate in technology-based competitions.
• Demonstrate your technical abilities.
• Challenge yourself through innovation.
• Compete with fellow students.

Prize Pool: To be announced.
Team Size: To be confirmed.
Event Date: January 9, 2027.
Organised by: Burhani College, Mumbai.

Register Now: https://unstop.com/hackathons/technova-2027-burhani-college-mumbai-1786992`,
    eligibility: "Check the official registration page. Team size and prize pool to be confirmed.",
    tags: ["Technical", "Innovation", "Mumbai"],
  },
  {
    slug: "techfest-2026-iit-bombay",
    title: "Techfest 2026 – IIT Bombay",
    college: "IIT Bombay",
    organizerEmail: "iitb.admin@collegeevent.in",
    location: "IIT Bombay, Powai, Mumbai",
    categorySlug: "technical",
    start: "2026-12-22T09:00:00+05:30",
    end: "2026-12-24T20:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl: "https://techfest.org/",
    posterFile: path.join(POSTER_DIR, "techfest-iitb.png"),
    shortDescription:
      "Robotics, coding, AI, engineering competitions & exhibitions at Techfest, IIT Bombay.",
    description: `TECHFEST 2026 – IIT BOMBAY

Experience one of India's major science and technology festivals at IIT Bombay!

What to Expect:
• Robotics competitions.
• Coding challenges.
• Artificial intelligence competitions.
• Engineering and innovation challenges.
• Technology exhibitions.

Prize Pool: Depends on individual competitions.
Eligibility: Depends on individual competition rules.
Organised by: Techfest, IIT Bombay.

Official Website: https://techfest.org/`,
    eligibility: "Depends on individual competition rules on techfest.org.",
    tags: ["Robotics", "AI", "Coding", "Engineering", "Mumbai"],
  },
  {
    slug: "vishwanova-2-0-mit-wpu-pune",
    title: "VishwaNova 2.0 – National Project Hackathon",
    college: "MIT World Peace University, Pune",
    organizerEmail: "mitwpu@collegeevent.in",
    location: "MIT World Peace University, Kothrud, Pune",
    categorySlug: "hackathons",
    start: "2027-01-30T09:00:00+05:30",
    end: "2027-01-30T19:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl: "https://vishwanova.in/",
    posterFile: path.join(POSTER_DIR, "vishwanova-2-0.png"),
    shortDescription:
      "National project hackathon & innovation showcase at MIT World Peace University, Pune. Finale: Jan 30, 2027.",
    description: `VISHWANOVA 2.0 – NATIONAL PROJECT HACKATHON

Have an innovative project idea? Transform your concept into a working solution at VishwaNova 2.0!

The Challenge:
• Develop innovative project solutions.
• Demonstrate technical and engineering skills.
• Solve real-world problems.
• Showcase your project to industry and academic experts.

Prize Pool: To be confirmed.
Team Size: To be confirmed.
Finale: January 30, 2027.
Organised by: MIT World Peace University, Pune.

Register Now: https://vishwanova.in/`,
    eligibility: "Check vishwanova.in for official registration rules and team requirements.",
    tags: ["Hackathon", "Project Expo", "Engineering", "Pune"],
  },
  {
    slug: "smart-mobility-innovation-challenge-2026-ait-pune",
    title: "Smart Mobility Innovation Challenge 2026",
    college: "Army Institute of Technology",
    organizerEmail: "aitpune@collegeevent.in",
    location: "Army Institute of Technology, Dighi Hills, Pune",
    categorySlug: "robotics",
    start: "2026-12-21T09:00:00+05:30",
    end: "2026-12-21T18:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl:
      "https://unstop.com/hackathons/smart-mobility-innovation-challenge-2026-army-institute-of-technology-pune-1836830",
    posterFile: path.join(POSTER_DIR, "smart-mobility-2026.png"),
    shortDescription:
      "Smart transportation & mobility technology innovation challenge at Army Institute of Technology, Pune.",
    description: `SMART MOBILITY INNOVATION CHALLENGE 2026

Interested in smart transportation, mobility technology and engineering innovation? Here's your opportunity!

The Challenge:
• Develop smart mobility solutions.
• Explore innovative transportation technologies.
• Solve real-world mobility problems.
• Showcase engineering and technical creativity.

Prize Pool: To be confirmed.
Team Size: To be confirmed.
Organised by: Army Institute of Technology, Pune.

Register Now & Check Dates: https://unstop.com/hackathons/smart-mobility-innovation-challenge-2026-army-institute-of-technology-pune-1836830`,
    eligibility: "Check the official registration page for rules, schedule, and team size.",
    tags: ["Smart Mobility", "Transportation", "Engineering", "Pune"],
  },
  {
    slug: "bypass-ctf-ait-pune",
    title: "Bypass CTF – Capture The Flag",
    college: "Army Institute of Technology",
    organizerEmail: "aitpune@collegeevent.in",
    location: "Army Institute of Technology, Dighi Hills, Pune",
    categorySlug: "technical",
    start: "2026-12-26T09:00:00+05:30",
    end: "2027-01-23T18:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl:
      "https://unstop.com/hackathons/bypass-ctf-army-institute-of-technology-ait-pune-1850647",
    posterFile: path.join(OFFICIAL_DIR, "bypass-ctf.bin"),
    shortDescription:
      "Cybersecurity & ethical hacking Capture The Flag competition at AIT Pune. Online: Dec 26 · Offline: Jan 23.",
    description: `BYPASS CTF – CAPTURE THE FLAG

Passionate about cybersecurity, ethical hacking and solving complex technical challenges?

The Challenge:
• Solve cybersecurity challenges.
• Test your problem-solving skills.
• Explore security-related technical problems.
• Compete with cybersecurity enthusiasts.

Prize Pool: To be confirmed.
Team Size: To be confirmed.
Online Round: December 26, 2026.
Offline Round: January 23, 2027.
Organised by: Army Institute of Technology, Pune.

Register Now: https://unstop.com/hackathons/bypass-ctf-army-institute-of-technology-ait-pune-1850647`,
    eligibility: "Check the official registration page for rules and team size.",
    tags: ["Cybersecurity", "CTF", "Ethical Hacking", "Pune"],
  },
  {
    slug: "techfiesta-2027-pict-pune",
    title: "TechFiesta 2027 – International Hackathon",
    college: "Pune Institute of Computer Technology (PICT)",
    organizerEmail: "pict@collegeevent.in",
    location: "Pune Institute of Computer Technology (PICT), Dhankawadi, Pune",
    categorySlug: "hackathons",
    start: "2027-02-20T09:00:00+05:30",
    end: "2027-02-21T18:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl: "https://techfiesta.pict.edu/registration",
    posterFile: path.join(OFFICIAL_DIR, "techfiesta.bin"),
    shortDescription:
      "International Hackathon at PICT Pune. ₹3.5 Lakh+ advertised prize pool. Feb 20–21, 2027.",
    description: `TECHFIESTA 2027 – INTERNATIONAL HACKATHON

Compete with innovative developers and build something extraordinary at TechFiesta 2027!

The Challenge:
• Develop innovative technology solutions.
• Demonstrate coding and engineering skills.
• Collaborate with talented developers.
• Present your project to the judging panel.

Prize Pool: ₹3.5 Lakh+ advertised.
Team Size: Check official registration rules.
Event Dates: February 20–21, 2027.
Organised by: Pune Institute of Computer Technology (PICT), Pune.

Register Now: https://techfiesta.pict.edu/registration`,
    eligibility: "Check official registration rules on techfiesta.pict.edu/registration.",
    tags: ["Hackathon", "International", "Coding", "Pune"],
    prizes: [
      {
        title: "Advertised Prize Pool",
        cashPrize: 350000,
        goodies: "₹3.5 Lakh+ advertised prize pool",
      },
    ],
  },
  {
    slug: "genesis-6-ait-pune",
    title: "GENESIS 6 – National Game Jam and Hackathon",
    college: "Army Institute of Technology",
    organizerEmail: "aitpune@collegeevent.in",
    location: "Army Institute of Technology, Dighi Hills, Pune",
    categorySlug: "gaming",
    start: "2027-03-05T09:00:00+05:30",
    end: "2027-03-06T18:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl:
      "https://unstop.com/hackathons/genesis-6-army-institute-of-technologypune-1836681",
    posterFile: path.join(POSTER_DIR, "genesis-6.png"),
    shortDescription:
      "National Game Jam and Hackathon at Army Institute of Technology, Pune. Imagine. Develop. Play.",
    description: `GENESIS 6 – NATIONAL GAME JAM AND HACKATHON

Passionate about gaming, programming and creative technology? Take part in GENESIS 6!

The Challenge:
• Explore game development.
• Develop creative gaming solutions.
• Showcase programming and design skills.
• Collaborate with fellow developers.

Prize Pool: To be announced.
Team Size: To be confirmed.
Organised by: Army Institute of Technology, Pune.

Register Now & Check Dates: https://unstop.com/hackathons/genesis-6-army-institute-of-technologypune-1836681`,
    eligibility: "Check the official registration page for rules, schedule, and team size.",
    tags: ["Game Jam", "Gaming", "Hackathon", "Pune"],
  },
  {
    slug: "code-red-solutions-2k27-ait-pune",
    title: "Code Red – Solutions 2K27",
    college: "Army Institute of Technology",
    organizerEmail: "aitpune@collegeevent.in",
    location: "Army Institute of Technology, Dighi Hills, Pune",
    categorySlug: "technical",
    start: "2027-03-05T09:00:00+05:30",
    end: "2027-03-06T18:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl:
      "https://unstop.com/hackathons/code-red-solutions-2k27-army-institute-of-technology-ait-pune-1801200",
    posterFile: path.join(OFFICIAL_DIR, "codered.bin"),
    shortDescription:
      "Competitive programming challenge at AIT Pune (Solutions 2K27). Think Fast. Code Smart.",
    description: `CODE RED – SOLUTIONS 2K27

Solve complex programming problems and test your logical thinking at Code Red!

The Challenge:
• Demonstrate your coding abilities.
• Solve programming challenges.
• Test your logical thinking.
• Compete with fellow programmers.

Prize Pool: To be confirmed.
Team Size: To be confirmed.
Organised by: Army Institute of Technology, Pune.

Register Now: https://unstop.com/hackathons/code-red-solutions-2k27-army-institute-of-technology-ait-pune-1801200`,
    eligibility: "Check the official registration page for rules, schedule, and team size.",
    tags: ["Competitive Programming", "Coding", "Solutions 2K27", "Pune"],
  },
  {
    slug: "ethon-solutions-2k27-ait-pune",
    title: "Ethon – Solutions 2K27",
    college: "Army Institute of Technology",
    organizerEmail: "aitpune@collegeevent.in",
    location: "Army Institute of Technology, Dighi Hills, Pune",
    categorySlug: "technical",
    start: "2027-03-05T09:00:00+05:30",
    end: "2027-03-05T18:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl:
      "https://unstop.com/hackathons/ethon-solutions-2k27-army-institute-of-technology-pune-1799758",
    posterFile: path.join(OFFICIAL_DIR, "ethon.bin"),
    shortDescription:
      "Technical problem-solving and programming competition at AIT Pune (Solutions 2K27).",
    description: `ETHON – SOLUTIONS 2K27

Test your technical knowledge and problem-solving abilities at Ethon!

The Challenge:
• Participate in technical challenges.
• Showcase your programming abilities.
• Demonstrate logical thinking.
• Compete with other students.

Prize Pool: To be confirmed.
Team Size: To be confirmed.
Organised by: Army Institute of Technology, Pune.

Register Now: https://unstop.com/hackathons/ethon-solutions-2k27-army-institute-of-technology-pune-1799758`,
    eligibility: "Check the official registration page for rules, schedule, and team size.",
    tags: ["Technical", "Programming", "Solutions 2K27", "Pune"],
  },
  {
    slug: "she-code-solutions-2k27-ait-pune",
    title: "She Code – Solutions 2K27",
    college: "Army Institute of Technology",
    organizerEmail: "aitpune@collegeevent.in",
    location: "Army Institute of Technology, Dighi Hills, Pune",
    categorySlug: "technical",
    start: "2027-03-06T09:00:00+05:30",
    end: "2027-03-06T18:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl:
      "https://unstop.com/hackathons/she-code-solutions-2k27-army-institute-of-technology-pune-1802089",
    posterFile: path.join(OFFICIAL_DIR, "shecode.bin"),
    shortDescription:
      "Women-in-tech coding opportunity at Army Institute of Technology, Pune (Solutions 2K27).",
    description: `SHE CODE – SOLUTIONS 2K27

A coding opportunity for women passionate about technology and programming!

The Challenge:
• Showcase your programming skills.
• Solve coding challenges.
• Demonstrate technical creativity.
• Compete with fellow participants.

Prize Pool: To be confirmed.
Team Size: To be confirmed.
Organised by: Army Institute of Technology, Pune.

Register Now: https://unstop.com/hackathons/she-code-solutions-2k27-army-institute-of-technology-pune-1802089`,
    eligibility: "Check the official registration page for rules, schedule, and team size.",
    tags: ["Women in Tech", "Coding", "Solutions 2K27", "Pune"],
  },
  {
    slug: "sql-mania-solutions-2k27-ait-pune",
    title: "SQL Mania – Solutions 2K27",
    college: "Army Institute of Technology",
    organizerEmail: "aitpune@collegeevent.in",
    location: "Army Institute of Technology, Dighi Hills, Pune",
    categorySlug: "technical",
    start: "2027-03-05T09:00:00+05:30",
    end: "2027-03-05T18:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl:
      "https://unstop.com/hackathons/sql-mania-solutions-2k27-army-institute-of-technology-pune-1799761",
    posterFile: path.join(POSTER_DIR, "sql-mania-2k27.png"),
    shortDescription:
      "Database and SQL query challenge at Army Institute of Technology, Pune (Solutions 2K27).",
    description: `SQL MANIA – SOLUTIONS 2K27

Passionate about databases, SQL and data management? Put your database knowledge to the test!

The Challenge:
• Solve SQL-related challenges.
• Demonstrate database knowledge.
• Test query-writing skills.
• Showcase logical problem-solving.

Prize Pool: To be confirmed.
Team Size: To be confirmed.
Organised by: Army Institute of Technology, Pune.

Register Now: https://unstop.com/hackathons/sql-mania-solutions-2k27-army-institute-of-technology-pune-1799761`,
    eligibility: "Check the official registration page for rules, schedule, and team size.",
    tags: ["SQL", "Databases", "Solutions 2K27", "Pune"],
  },
  {
    slug: "inceptrix-3-0-jain-university-bengaluru",
    title: "Inceptrix 3.0 – National Hackathon",
    college: "JAIN University, Faculty of Engineering and Technology, Bengaluru",
    organizerEmail: "jain@collegeevent.in",
    location: "JAIN University, Faculty of Engineering and Technology, Bengaluru",
    categorySlug: "hackathons",
    start: "2027-02-19T09:00:00+05:30",
    end: "2027-02-20T18:00:00+05:30",
    team: [4, 5],
    isFree: true,
    fee: 0,
    externalUrl:
      "https://unstop.com/hackathons/inceptrix-30-faculty-of-engineering-and-technology-jain-deemed-to-be-university-1794479",
    posterFile: path.join(POSTER_DIR, "inceptrix-3-0.png"),
    shortDescription:
      "National-level hackathon at JAIN University FET, Bengaluru. Teams of 4–5, ₹2.5 Lakh prize pool. Feb 19–20, 2027.",
    description: `INCEPTRIX 3.0 – NATIONAL HACKATHON

Turn your technical ideas into innovative solutions at INCEPTRIX 3.0!

The Challenge:
• Build innovative technology solutions.
• Demonstrate your coding and engineering skills.
• Collaborate with fellow developers.
• Compete in a national-level hackathon.

Prize Pool: ₹2.5 Lakh advertised.
Team Size: 4–5 members.
Event Dates: February 19–20, 2027.
Organised by: JAIN University, Faculty of Engineering and Technology, Bengaluru.

Register Now: https://unstop.com/hackathons/inceptrix-30-faculty-of-engineering-and-technology-jain-deemed-to-be-university-1794479`,
    eligibility: "Teams of 4–5 members. Check official Unstop page for full eligibility.",
    tags: ["Hackathon", "Engineering", "National", "Bengaluru"],
    prizes: [
      {
        title: "Advertised Prize Pool",
        cashPrize: 250000,
        goodies: "₹2.5 Lakh advertised prize pool",
      },
    ],
  },
  {
    slug: "dastaan-27-neural-chronicles-amrita-bengaluru",
    title: "Dastaan '27 – Neural Chronicles",
    college: "Amrita School of Engineering, Bengaluru",
    organizerEmail: "amritablr@collegeevent.in",
    location: "Amrita School of Engineering, Bengaluru",
    categorySlug: "ai",
    start: "2027-01-29T09:00:00+05:30",
    end: "2027-01-31T18:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl: "https://dastaan.amrita.edu/",
    posterFile: path.join(OFFICIAL_DIR, "dastaan.bin"),
    shortDescription:
      "Technology, innovation & creative student festival at Amrita School of Engineering, Bengaluru. Jan 29–31, 2027.",
    description: `DASTAAN '27 – NEURAL CHRONICLES

Explore Dastaan 2027 at Amrita School of Engineering, Bengaluru!

What to Expect:
• Student festival activities.
• Technology and innovation experiences.
• Inter-college participation opportunities.

Prize Pool: To be announced.
Eligibility: Check official event announcements.
Event Dates: January 29–31, 2027.
Organised by: Amrita School of Engineering, Bengaluru.
Registration passes: Check official website for availability.

Official Event Page: https://dastaan.amrita.edu/`,
    eligibility: "Check official event announcements and pass availability on dastaan.amrita.edu.",
    tags: ["AI", "Technology", "Student Festival", "Bengaluru"],
  },
  {
    slug: "cubyc-fest-2027-christ-bengaluru",
    title: "CUBYC Fest 2027",
    college: "CHRIST (Deemed to be University), Yeshwanthpur, Bengaluru",
    organizerEmail: "christblr@collegeevent.in",
    location: "CHRIST (Deemed to be University), Yeshwanthpur, Bengaluru",
    categorySlug: "cultural",
    start: "2027-02-04T09:00:00+05:30",
    end: "2027-02-05T18:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl: "https://cubycfest.christuniversity.in/",
    posterFile: path.join(OFFICIAL_DIR, "cubyc.bin"),
    shortDescription:
      "College culture, competitions & student talent at CHRIST University Yeshwanthpur, Bengaluru. Listed: Feb 4–5, 2027.",
    description: `CUBYC FEST 2027

Experience college culture, competitions and student talent at CUBYC FEST 2027!

What to Expect:
• College festival activities.
• Student competitions.
• Cultural and creative experiences.
• Opportunities to connect with students.

Prize Pool: To be announced.
Eligibility: Check individual event announcements.
Listed Event Dates: February 4–5, 2027 (confirm with organisers).
Organised by: CHRIST (Deemed to be University), Yeshwanthpur, Bengaluru.

Official Event Page: https://cubycfest.christuniversity.in/`,
    eligibility: "Check individual event announcements on cubycfest.christuniversity.in.",
    tags: ["Cultural", "Festival", "Competitions", "Bengaluru"],
  },
  {
    slug: "hack-with-bangalore-5-0-devnovate",
    title: "Hack With Bangalore 5.0",
    college: "Devnovate, Bengaluru",
    organizerEmail: "devnovate@collegeevent.in",
    location: "Bengaluru, Karnataka",
    categorySlug: "hackathons",
    start: "2027-01-05T09:00:00+05:30",
    end: "2027-01-05T21:00:00+05:30",
    isFree: true,
    fee: 0,
    externalUrl: "https://devnovate.co/event/hack-with-bangalore-50",
    posterFile: path.join(OFFICIAL_DIR, "hack-blr.bin"),
    shortDescription:
      "Developer & student builder hackathon in Bengaluru by Devnovate. Event Date: Jan 5, 2027.",
    description: `HACK WITH BANGALORE 5.0

Join developers, students and technology enthusiasts at Hack With Bangalore 5.0!

The Challenge:
• Build technology-driven solutions.
• Collaborate with developers.
• Showcase your technical abilities.
• Solve real-world problems.

Prize Pool: To be confirmed.
Team Size: Check official registration rules.
Event Date: January 5, 2027.
Organised by: Devnovate, Bengaluru.

Register Now: https://devnovate.co/event/hack-with-bangalore-50`,
    eligibility: "Check official registration rules on devnovate.co.",
    tags: ["Hackathon", "Developers", "Bengaluru"],
  },
];

function detectImageType(buf: Buffer): { ext: string; contentType: string } {
  if (buf[0] === 0xff && buf[1] === 0xd8) return { ext: "jpg", contentType: "image/jpeg" };
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47)
    return { ext: "png", contentType: "image/png" };
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP")
    return { ext: "webp", contentType: "image/webp" };
  return { ext: "png", contentType: "image/png" };
}

async function uploadBanner(organizerId: string, filePath: string): Promise<string> {
  if (!existsSync(filePath)) throw new Error(`Missing poster file: ${filePath}`);
  const bucket = process.env.NEON_STORAGE_BUCKET;
  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  if (!bucket || !endpoint) throw new Error("NEON_STORAGE_BUCKET / AWS_ENDPOINT_URL_S3 not set");

  const body = readFileSync(filePath);
  const { ext, contentType } = detectImageType(body);
  const key = `events/${organizerId}/${randomUUID()}.${ext}`;

  await new S3Client({ forcePathStyle: true }).send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return `${endpoint}/${bucket}/${key}`;
}

async function ensureCollegeOrganizer(seed: {
  college: string;
  email: string;
  address: string;
  website: string;
  description?: string;
}) {
  await prisma.college.upsert({
    where: { name: seed.college },
    update: {},
    create: { name: seed.college },
  });

  if (!(await prisma.user.findUnique({ where: { email: seed.email } }))) {
    await auth.api.signUpEmail({
      body: { email: seed.email, password: randomBytes(16).toString("hex"), name: seed.college },
    });
  }

  return prisma.user.update({
    where: { email: seed.email },
    data: {
      role: "ORGANIZER",
      emailVerified: true,
      organizerProfile: {
        upsert: {
          create: {
            college: seed.college,
            department: "Student Council",
            position: "Fest Committee",
            address: seed.address,
            website: seed.website,
            description: seed.description,
            verificationStatus: "APPROVED",
            approvedAt: new Date(),
          },
          update: {
            college: seed.college,
            address: seed.address,
            website: seed.website,
            ...(seed.description ? { description: seed.description } : {}),
            verificationStatus: "APPROVED",
          },
        },
      },
    },
    select: { id: true, email: true },
  });
}

(async () => {
  // 1. Ensure all 11 newly introduced host colleges & approved organizers exist
  for (const col of COLLEGES) {
    await ensureCollegeOrganizer(col);
  }
  console.log(`Ensured ${COLLEGES.length} new host colleges & approved organizer profiles.`);

  const cats = Object.fromEntries((await prisma.category.findMany()).map((c) => [c.slug, c.id]));

  // 2. Sync HackCrypt 2.0 & ENCHAINER 2K27 existing rows cleanly to match latest listing details (preserve existing images)
  const hackCrypt = await prisma.event.findUnique({
    where: { slug: "hackcrypt-2-0-trcac" },
    select: { id: true, details: true },
  });
  if (hackCrypt && hackCrypt.details && typeof hackCrypt.details === "object") {
    const d = hackCrypt.details as Record<string, Record<string, unknown>>;
    await prisma.event.update({
      where: { id: hackCrypt.id },
      data: {
        title: "HackCrypt 2.0 – Beyond the Red Line",
        details: {
          ...d,
          basic: { ...(d.basic ?? {}), title: "HackCrypt 2.0 – Beyond the Red Line" },
          rules: { ...(d.rules ?? {}), prizes: [] },
          registration: {
            ...(d.registration ?? {}),
            externalUrl:
              "https://unstop.com/hackathons/hackcrypt-20-beyond-the-red-line-thakur-ramnarayan-college-of-arts-and-commerce-1850696",
          },
        },
      },
    });
    console.log("synced existing:", "hackcrypt-2-0-trcac");
  }

  const enchainer = await prisma.event.findUnique({
    where: { slug: "enchainer-2k27-gibs-bengaluru" },
    select: { id: true, details: true },
  });
  if (enchainer && enchainer.details && typeof enchainer.details === "object") {
    const d = enchainer.details as Record<string, Record<string, unknown>>;
    await prisma.event.update({
      where: { id: enchainer.id },
      data: {
        details: {
          ...d,
          basic: {
            ...(d.basic ?? {}),
            shortDescription:
              "Free fest at GIBS Business School, Bengaluru with 10 competitions across management, strategy & culture. Jan 12, 2027.",
          },
          rules: { ...(d.rules ?? {}), prizes: [] },
        },
      },
    });
    console.log("synced existing:", "enchainer-2k27-gibs-bengaluru");
  }

  // 3. Upsert the 21 new events, each with an uploaded Neon S3 banner + hero EventImage
  const orgMap = new Map<string, { id: string; email: string }>();
  for (const ev of NEW_EVENTS) {
    const categoryId = cats[ev.categorySlug];
    if (!categoryId) throw new Error(`Missing category slug: ${ev.categorySlug}`);

    let organizer = orgMap.get(ev.organizerEmail);
    if (!organizer) {
      organizer = await ensureCollegeOrganizer({
        college: ev.college,
        email: ev.organizerEmail,
        address: ev.location,
        website: ev.externalUrl,
      });
      orgMap.set(ev.organizerEmail, organizer);
    }

    const existing = await prisma.event.findUnique({
      where: { slug: ev.slug },
      include: { images: true },
    });

    const replaceOfficial = process.argv.includes("--replace-official") && ev.posterFile.startsWith(OFFICIAL_DIR);
    let imageUrl = existing?.images.find((i) => i.isHero)?.url || existing?.images[0]?.url;
    if (!imageUrl || replaceOfficial) {
      imageUrl = await uploadBanner(organizer.id, ev.posterFile);
    }

    const [minTeam, maxTeam] = ev.team ?? [1, 1];
    const isTeam = maxTeam > 1;

    const details = {
      basic: {
        title: ev.title,
        slug: ev.slug,
        category: categoryId,
        shortDescription: ev.shortDescription,
        description: ev.description,
        tags: ev.tags,
        visibility: "PUBLIC",
        isFeatured: false,
      },
      media: { banner: imageUrl },
      rules: {
        eligibility: ev.eligibility,
        instructions: `Register on the official portal: ${ev.externalUrl}`,
        judgingCriteria: "",
        prizes: ev.prizes ?? [],
        faqs: [],
      },
      venue: {
        venueType: "OFFLINE",
        venueLocation: ev.location,
        address: ev.location,
        googleMapsLink: `https://maps.google.com/?q=${encodeURIComponent(ev.location)}`,
      },
      contact: {
        coordinatorName: ev.college,
        coordinatorEmail: organizer.email,
        coordinatorPhone: "",
        website: ev.externalUrl,
      },
      pricing: { fee: ev.fee, isFree: ev.isFree, payAtVenue: false, ticketingEnabled: false },
      schedule: {
        registrationOpens: new Date().toISOString(),
        registrationCloses: "",
        start: new Date(ev.start).toISOString(),
        end: new Date(ev.end).toISOString(),
        timezone: "Asia/Kolkata",
      },
      registration: {
        isTeam,
        minTeamSize: minTeam,
        maxTeamSize: maxTeam,
        maxRegistrations: NO_LIMIT,
        hideSeats: true,
        externalUrl: ev.externalUrl,
      },
      certificates: { autoGenerate: false },
    };

    if (existing) {
      if (replaceOfficial && existing.images.length > 0) {
        await prisma.eventImage.deleteMany({ where: { eventId: existing.id } });
      }
      await prisma.event.update({
        where: { id: existing.id },
        data: {
          title: ev.title,
          description: ev.description,
          date: new Date(ev.start),
          location: ev.location,
          status: "PUBLISHED",
          isClosed: false,
          eventType: isTeam ? "TEAM" : "INDIVIDUAL",
          teamMinSize: minTeam,
          teamMaxSize: maxTeam,
          categoryId,
          details,
          ...(existing.images.length === 0 || replaceOfficial
            ? { images: { create: { url: imageUrl, isHero: true } } }
            : {}),
        },
      });
      console.log("updated:", ev.slug, imageUrl);
    } else {
      await prisma.event.create({
        data: {
          slug: ev.slug,
          title: ev.title,
          description: ev.description,
          date: new Date(ev.start),
          location: ev.location,
          capacity: NO_LIMIT,
          status: "PUBLISHED",
          isClosed: false,
          eventType: isTeam ? "TEAM" : "INDIVIDUAL",
          teamMinSize: minTeam,
          teamMaxSize: maxTeam,
          details,
          organizerId: organizer.id,
          categoryId,
          images: { create: { url: imageUrl, isHero: true } },
        },
      });
      console.log("created:", ev.slug, imageUrl);
    }
  }

  console.log("Done seeding all 28 competition opportunities and colleges!");
  process.exit(0);
})();

/**
 * The real campuses shown on the public site (homepage "Trending Campuses" and /colleges).
 * Organizer sign-ups type their college free-hand ("vesit ", "Vivekanand Educational Society's of institude…"),
 * so each campus has a pattern that maps those spellings onto one canonical entry. Anything that matches
 * no campus (test/demo organizers, typos) is simply not listed.
 * To list another campus, add an entry here.
 */
export interface Campus {
  slug: string;
  name: string;
  short: string; // compact name for tight spots (hero)
  area: string; // neighbourhood + city, shown on cards
  city: string;
  state: string;
  /** Real campus photo under /public/campuses; leave unset to show a neutral placeholder (never a wrong-campus stock photo). */
  img?: string;
  /** Required attribution for the photo's licence. */
  credit?: { text: string; url: string };
  /** Editorial rating shown on the card and campus page. Hand-set, NOT computed from reviews (there is no review system). */
  rating?: number;
  /** Official logo under /public/campuses, shown in the college page header. */
  logo?: string;
  /** Short celebratory tag shown on the campus card (e.g. a current big event). */
  tag?: string;
  /** Official college website. */
  site?: string;
  /** Brand colours + verifiable credentials for the campus's dedicated page. Omit for the neutral default look. */
  brand?: { accent: string; deep: string; /** lighter accent for text on dark backgrounds */ light: string; credentials: [string, string][] };
  match: RegExp;
}

export const CAMPUSES: Campus[] = [
  {
    slug: "iit-bombay",
    name: "IIT Bombay",
    short: "IIT Bombay",
    area: "Powai, Mumbai",
    city: "Mumbai",
    state: "Maharashtra",
    img: "/campuses/iit-bombay.jpg",
    logo: "/campuses/iitb-logo.png",
    site: "https://www.iitb.ac.in",
    credit: {
      text: "Photo: Shishirdasika, CC BY-SA 4.0",
      url: "https://commons.wikimedia.org/wiki/File:Main_building_in_IIT_Bombay.jpg",
    },
    match: /\b(iit\s*bombay|iitb)\b/i,
  },
  {
    slug: "atharva-university",
    name: "Atharva University",
    short: "Atharva Univ.",
    area: "Malad West, Mumbai",
    city: "Mumbai",
    state: "Maharashtra",
    img: "/campuses/atharva.jpg", // shared sister-campus photo (Atharva College of Engineering)
    logo: "/campuses/atharva-university-emblem.png",
    tag: "50th Project Friday · 4 Dec",
    rating: 5,
    site: "https://atharvauniversity.org",
    // Colour sampled from the official logo
    brand: { accent: "#9F343E", deep: "#7C282F", light: "#C98086", credentials: [["Private university", "Mumbai, Maharashtra"]] },
    match: /atharva\s*univ|\baum\b/i,
  },
  {
    slug: "atharva-college-of-engineering",
    name: "Atharva College of Engineering",
    short: "Atharva",
    area: "Malad West, Mumbai",
    city: "Mumbai",
    state: "Maharashtra",
    img: "/campuses/atharva.jpg",
    credit: { text: "Photo: Atharva College of Engineering", url: "https://atharvacoe.ac.in" },
    rating: 5,
    logo: "/campuses/atharva-logo.png",
    site: "https://atharvacoe.ac.in",
    // Colours sampled from the official logo; credentials as stated on atharvacoe.ac.in
    brand: {
      accent: "#F25E36",
      deep: "#C23E17",
      light: "#FF8A63",
      credentials: [
        ["AICTE approved", "DTE Code EN3203"],
        ["Affiliated to", "University of Mumbai"],
        ["NAAC re-accredited", "'A+' Grade"],
      ],
    },
    match: /atharva(?!\s*univ)/i,
  },
  {
    slug: "chetana-college",
    name: "Chetana College",
    short: "Chetana",
    area: "Bandra East, Mumbai",
    city: "Mumbai",
    state: "Maharashtra",
    img: "/campuses/chetana.jpg",
    logo: "/campuses/chetana-logo.png",
    tag: "TATVA 2026 · 17 Dec",
    site: "https://www.chetanacollege.in",
    // Colour sampled from the official Chetana crest; credentials from official college materials
    brand: {
      accent: "#0B3B8C",
      deep: "#082A66",
      light: "#5B8DEF",
      credentials: [
        ["NAAC Re-accredited", "'A' Grade (Autonomous)"],
        ["ISO Certified", "ISO 21001 : 2018"],
        ["Legacy", "50 Years of Excellence"],
      ],
    },
    match: /\bchetana\b/i,
  },
  {
    slug: "thakur-ramnarayan-college-of-arts-and-commerce",
    name: "Thakur Ramnarayan College of Arts and Commerce",
    short: "TRCAC",
    area: "Dahisar East, Mumbai",
    city: "Mumbai",
    state: "Maharashtra",
    img: "/campuses/trcac.jpg",
    logo: "/campuses/trcac-logo.png",
    site: "https://www.trcac.org.in",
    brand: { accent: "#1D4ED8", deep: "#1E3A8A", light: "#60A5FA", credentials: [] },
    match: /thakur\s*ramnarayan|\btrcac\b/i,
  },
  {
    slug: "thakur-college-of-engineering-and-technology",
    name: "Thakur College of Engineering and Technology",
    short: "TCET",
    area: "Kandivali East, Mumbai",
    city: "Mumbai",
    state: "Maharashtra",
    img: "/campuses/tcet.webp",
    logo: "/campuses/tcet-logo.png",
    site: "https://www.tcetmumbai.in",
    brand: { accent: "#0E4C92", deep: "#093366", light: "#5B9AE6", credentials: [] },
    match: /thakur\s*college\s*of\s*engineering|\btcet\b/i,
  },
  {
    slug: "k-j-somaiya-school-of-engineering",
    name: "K. J. Somaiya School of Engineering",
    short: "KJSSE",
    area: "Vidyavihar, Mumbai",
    city: "Mumbai",
    state: "Maharashtra",
    img: "/campuses/kjsse.jpg",
    logo: "/campuses/kjsse-logo.svg",
    site: "https://kjsce.somaiya.edu",
    credit: {
      text: "Photo: Wikimedia Commons, CC BY-SA 4.0",
      url: "https://commons.wikimedia.org/wiki/File:Auditorium_Somaiya_Institute_Mumbai.JPG",
    },
    brand: { accent: "#B7202E", deep: "#8E1622", light: "#E86B76", credentials: [] },
    match: /somaiya|\bkjsse\b|\bkjsce\b/i,
  },
  {
    slug: "army-institute-of-technology",
    name: "Army Institute of Technology",
    short: "AIT Pune",
    area: "Dighi Hills, Pune",
    city: "Pune",
    state: "Maharashtra",
    img: "/campuses/ait-pune.jpg",
    logo: "/campuses/ait-pune-logo.png",
    site: "https://www.aitpune.com",
    brand: { accent: "#1E40AF", deep: "#1E3A8A", light: "#60A5FA", credentials: [] },
    match: /army\s*institute|\bait\s*pune\b/i,
  },
  {
    slug: "indira-university-indira-college-of-commerce-and-science",
    name: "Indira University / Indira College of Commerce and Science",
    short: "Indira Pune",
    area: "Tathawade, Pune",
    city: "Pune",
    state: "Maharashtra",
    img: "/campuses/indira-pune.webp",
    logo: "/campuses/indira-pune-logo.webp",
    site: "https://indirauniversity.edu.in",
    brand: { accent: "#0F5E78", deep: "#0B4254", light: "#38A3C7", credentials: [] },
    match: /\bindira\b/i,
  },
  {
    slug: "mit-art-design-and-technology-university",
    name: "MIT Art, Design and Technology University",
    short: "MIT-ADT",
    area: "Loni Kalbhor, Pune",
    city: "Pune",
    state: "Maharashtra",
    img: "/campuses/mit-adt.jpg",
    logo: "/campuses/mit-adt-logo.png",
    site: "https://mituniversity.ac.in",
    credit: {
      text: "Photo: Wikimedia Commons, CC BY-SA 3.0",
      url: "https://commons.wikimedia.org/wiki/File:MIT_Building_Loni,Pune.JPG",
    },
    brand: { accent: "#4C1D95", deep: "#3B0764", light: "#8B5CF6", credentials: [] },
    match: /\bmit[\s-]*(adt|art)/i,
  },
  {
    slug: "gibs-business-school",
    name: "GIBS Business School",
    short: "GIBS",
    area: "Bengaluru, Karnataka",
    city: "Bengaluru",
    state: "Karnataka",
    img: "/campuses/gibs-bengaluru.webp",
    logo: "/campuses/gibs-bengaluru-logo.png",
    site: "https://gibs.edu.in",
    brand: { accent: "#991B1B", deep: "#7F1D1D", light: "#EF4444", credentials: [] },
    match: /\bgibs\b/i,
  },
  // Hidden for now (uncomment to list VESIT again):
  // {
  //   slug: "vesit",
  //   name: "Vivekanand Education Society's Institute of Technology",
  //   short: "VESIT",
  //   area: "Chembur, Mumbai",
  //   city: "Mumbai",
  //   state: "Maharashtra",
  //   img: "/campuses/vesit.jpg",
  //   credit: {
  //     text: "Photo: Dude7190, CC BY-SA 3.0",
  //     url: "https://commons.wikimedia.org/wiki/File:VESIT_new_building.JPG",
  //   },
  //   match: /vivekanand|\bvesit\b/i,
  // },
];

/** The listed campus an organizer's free-text college belongs to, or undefined if it isn't one of them. `list` adds the DB-registered colleges (see lib/colleges.ts). */
export function campusFor(college: string | null | undefined, list: Campus[] = CAMPUSES): Campus | undefined {
  const c = college?.trim();
  return c ? list.find((x) => x.match.test(c)) : undefined;
}

export const campusBySlug = (slug: string, list: Campus[] = CAMPUSES): Campus | undefined => list.find((c) => c.slug === slug);

export const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const mix = (hex: string, to: number, amt: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (to - c) * amt));
  return "#" + ch.map((c) => c.toString(16).padStart(2, "0")).join("");
};

/** Accent chosen in the admin panel -> the three shades the college page uses (button, dark-mode text). */
export function brandFromAccent(hex: string | null | undefined) {
  if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return undefined;
  return { accent: hex, deep: mix(hex, 0, 0.22), light: mix(hex, 255, 0.35) };
}

/** Adds https:// to a bare domain; only http(s) links are ever returned. */
export function normalizeWebsite(v: string | null | undefined) {
  const t = v?.trim();
  if (!t) return undefined;
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

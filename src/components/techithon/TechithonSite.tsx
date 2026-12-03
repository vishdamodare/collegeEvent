"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useInView, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { toast } from "sonner";
import { signInWithGoogle } from "@/lib/auth-client";
import { RegistrationWizard, type WizardProfile } from "@/components/shared/RegistrationWizard";
import { CodeRain, CursorGlow } from "@/components/techithon/Backdrop";
import { Games } from "@/components/techithon/Games";

/* ──────────────── Content (edit here) ──────────────── */

const FEST_START = new Date("2026-12-04T10:00:00+05:30").getTime();
const PATH = "/techithon-27";

const HERO_LINES = ["Build. Break. Win.", "Design the digital face of TECHITHON'27", "₹5,000 for the best website developer", "Open to ALL students"];

// The brief, point by point
const CHALLENGE = [
  { icon: "🎨", title: "A classy front page", text: "An attractive homepage with special focus on the front-page design." },
  { icon: "📝", title: "Fest registration", text: "A fully functional TECHITHON'27 registration system." },
  { icon: "🎮", title: "Games & activities", text: "Interactive games and activities that make people stay." },
  { icon: "🧩", title: "Events & details", text: "Technical events, competitions and all the event details." },
  { icon: "📣", title: "Promotion", text: "Promote Atharva University and TECHITHON'27 with style." },
];

// Placeholder line-up: replace with the real events and details
const EVENTS = [
  { tag: "Flagship · ₹5,000 prize", title: "Website Building Competition", text: "Build the digital face of TECHITHON'27. The best website developer wins ₹5,000.", hot: true },
  { tag: "Solo · Open to all", title: "Bug Bounty Blitz", text: "Hunt down and fix bugs in a broken web app, against the clock." },
  { tag: "Solo · Open to all", title: "UI Showdown", text: "Redesign a screen in 30 minutes. Best taste wins." },
  { tag: "Teams · Open to all", title: "Code Relay", text: "Pass the baton: each teammate solves one stage of the challenge." },
  { tag: "Solo · Open to all", title: "Tech Quiz", text: "Rapid-fire questions on web, AI and computer science." },
  { tag: "Drop-in · Open to all", title: "Game Arena", text: "Play the TECHITHON games, set a score and climb the board." },
];

const PLAN = [
  { time: "10:00 AM", title: "Kick-off", text: "Opening at Atharva University, Mumbai." },
  { time: "Build", title: "Build sprint", text: "Teams and solo developers build their TECHITHON'27 websites." },
  { time: "Play", title: "Games & activities", text: "Quizzes, mini-games and the technical events run alongside." },
  { time: "Demo", title: "Demos & judging", text: "Every site is shown live and judged on design and function." },
  { time: "Win", title: "Winner announced", text: "The best website developer takes home ₹5,000." },
];

const FAQ = [
  { q: "Who can take part?", a: "Every student. TECHITHON'27 is open to ALL students, from any college." },
  { q: "What does it cost?", a: "Nothing. Registration is free and there is no seat limit." },
  { q: "How do I register?", a: "Tap Register, sign in with Google, confirm your details and your ticket (with a QR code) is ready in under a minute." },
  { q: "What do I need to build?", a: "A website for TECHITHON'27 with a classy homepage, a working registration system, games and interactive activities, event details, and promotion of Atharva University and TECHITHON'27." },
  { q: "What is the prize?", a: "The best website developer wins a prize worth ₹5,000." },
];

/* ──────────────── Small building blocks ──────────────── */

function Reveal({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Typewriter({ phrases }: { phrases: string[] }) {
  const [i, setI] = useState(0);
  const [n, setN] = useState(0);
  useEffect(() => {
    const p = phrases[i];
    const id = window.setTimeout(
      () => (n < p.length ? setN(n + 1) : (setI((i + 1) % phrases.length), setN(0))),
      n < p.length ? 55 : 1600,
    );
    return () => clearTimeout(id);
  }, [i, n, phrases]);
  return <span>{phrases[i].slice(0, n)}<span className="tt-blink text-[#22D3EE]">▍</span></span>;
}

function useCountdown(target: number) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, []);
  if (now === null) return null;
  const s = Math.max(0, Math.floor((target - now) / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60, over: s === 0 };
}

function Countdown() {
  const c = useCountdown(FEST_START);
  if (c?.over) return <p className="font-anton text-2xl tracking-wide text-[#F5C542]">It&apos;s happening NOW 🔥</p>;
  const units: [string, number | null][] = [["Days", c?.d ?? null], ["Hours", c?.h ?? null], ["Mins", c?.m ?? null], ["Secs", c?.s ?? null]];
  return (
    <div className="flex gap-2.5 sm:gap-4" role="timer" aria-label="Countdown to TECHITHON'27">
      {units.map(([label, v]) => (
        <div key={label} className="w-[4.4rem] rounded-2xl border border-white/15 bg-white/[0.06] py-3 text-center shadow-[0_10px_40px_-14px_#A855F7] backdrop-blur sm:w-24 sm:py-4">
          <div className="font-anton text-[2rem] leading-none tabular-nums sm:text-[2.8rem]">{v === null ? "--" : String(v).padStart(2, "0")}</div>
          <div className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/55 sm:text-xs">{label}</div>
        </div>
      ))}
    </div>
  );
}

const CODE = [
  ["<", "section", " class=", "\"hero\"", ">"],
  ["  <", "h1", ">", "TECHITHON'27", "</", "h1", ">"],
  ["  <", "Register", " free", "={true}", " />"],
  ["  <", "Games", " play", "={win}", " />"],
  ["</", "section", ">"],
];
const TONES = ["text-[#FF2E93]", "text-[#22D3EE]", "text-[#C4B5FD]", "text-[#F5C542]", "text-[#FF2E93]", "text-[#22D3EE]", "text-[#C4B5FD]"];

/** The first `count` characters of the sample code, split into coloured pieces per line. */
function typedLines(count: number) {
  let left = count;
  return CODE.map((parts) => {
    const out: { t: string; c: string }[] = [];
    for (let p = 0; p < parts.length && left > 0; p++) {
      const take = parts[p].slice(0, left);
      left -= take.length;
      out.push({ t: take, c: TONES[p % TONES.length] });
    }
    left -= 1; // newline
    return out;
  });
}

/** A floating browser window that "types" TECHITHON code, with a live preview underneath. */
function CodeWindow() {
  const flat = CODE.map((line) => line.join(""));
  const total = flat.reduce((n, l) => n + l.length + 1, 0);
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = window.setTimeout(() => setN(n >= total + 18 ? 0 : n + 1), n >= total ? 90 : 48);
    return () => clearTimeout(id);
  }, [n, total]);

  const lines = typedLines(n);
  const done = n >= total;
  const lastLine = lines.reduce((acc, l, i) => (l.length ? i : acc), 0);

  return (
    <div className="relative mx-auto w-full max-w-md" style={{ perspective: 1100 }}>
      <motion.div
        animate={{ y: [0, -12, 0], rotateX: [4, 1, 4], rotateY: [-10, -5, -10] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className="overflow-hidden rounded-2xl border border-white/20 bg-[#0F0830]/90 shadow-[0_40px_90px_-20px_#A855F7] backdrop-blur"
        style={{ transformStyle: "preserve-3d" }}
      >
        <div className="flex items-center gap-1.5 border-b border-white/10 bg-white/[0.05] px-4 py-3">
          <span className="size-3 rounded-full bg-[#FF5F57]" /><span className="size-3 rounded-full bg-[#FEBC2E]" /><span className="size-3 rounded-full bg-[#28C840]" />
          <span className="ml-3 truncate rounded-full bg-black/30 px-3 py-0.5 text-[11px] text-white/50">techithon-27.dev</span>
        </div>
        <pre className="min-h-[158px] overflow-hidden px-4 py-4 font-mono text-[12.5px] leading-6 sm:text-[13.5px]" aria-label="Animated TECHITHON'27 code sample">
          {lines.map((line, i) => (
            <div key={i} className="whitespace-pre">
              {line.map((seg, j) => <span key={j} className={seg.c}>{seg.t}</span>)}
              {!done && i === lastLine && <span className="tt-blink text-white">▍</span>}
            </div>
          ))}
        </pre>
        <motion.div
          animate={{ opacity: done ? 1 : 0.15, scale: done ? 1 : 0.97 }}
          transition={{ duration: 0.6 }}
          className="m-4 mt-0 rounded-xl bg-gradient-to-br from-[#FF2E93]/30 via-[#A855F7]/30 to-[#22D3EE]/30 p-4 text-center"
        >
          <p className="font-anton text-2xl tracking-wide">TECHITHON<span className="text-[#F5C542]">&apos;27</span></p>
          <p className="mt-1 text-[11px] uppercase tracking-[0.2em] text-white/70">Live preview</p>
        </motion.div>
      </motion.div>
      <div aria-hidden className="absolute -inset-6 -z-10 rounded-full bg-[#A855F7]/25 blur-3xl" />
    </div>
  );
}

function useCountUp(to: number, ms = 1600) {
  const ref = useRef<HTMLParagraphElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  const reduce = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (reduce) { const id = requestAnimationFrame(() => setN(to)); return () => cancelAnimationFrame(id); }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduce, to, ms]);
  return [ref, n] as const;
}

const SPARKS: [string, string, number][] = [["8%", "12%", 0], ["90%", "18%", 0.5], ["16%", "78%", 1], ["84%", "72%", 1.5], ["50%", "6%", 0.8], ["30%", "92%", 0.3], ["70%", "90%", 1.2]];

/* ──────────────── The site ──────────────── */

type Props = {
  event: { id: string; title: string; date: string; location: string; capacity: number; eventType: string; teamMinSize: number; teamMaxSize: number; additionalQuestions: unknown } | null;
  signedIn: boolean;
  isStudent: boolean;
  profile: WizardProfile | null;
  registered: boolean;
  ticketId: string | null;
  autoOpen: boolean;
};

export function TechithonSite({ event, signedIn, isStudent, profile, registered, ticketId, autoOpen }: Props) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [wizardOpen, setWizardOpen] = useState(autoOpen && isStudent && !registered);
  const [faq, setFaq] = useState<number | null>(0);
  const { scrollYProgress } = useScroll();
  const bar = useSpring(scrollYProgress, { stiffness: 140, damping: 24 });
  const [prizeRef, prize] = useCountUp(5000);

  const register = () => {
    if (!event) { toast.error("Registration isn't open yet."); return; }
    if (registered && ticketId) { router.push(`/dashboard/tickets/${ticketId}`); return; }
    if (!signedIn) {
      signInWithGoogle(`${PATH}?register=true`).then(({ error }) => { if (error) toast.error(error.message || "Couldn't reach Google sign-in. Please try again."); });
      return;
    }
    if (!isStudent) { toast.error("Registration is for student accounts."); return; }
    setWizardOpen(true);
  };

  const cta = registered ? "View my ticket 🎟️" : "Register free →";

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#07041A] text-white selection:bg-[#FF2E93]/40">
      <style>{`
        @keyframes tt-marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}
        @keyframes tt-shift{0%{background-position:0% 50%}100%{background-position:300% 50%}}
        @keyframes tt-twinkle{0%,100%{opacity:0;transform:scale(.3) rotate(0)}50%{opacity:1;transform:scale(1) rotate(45deg)}}
        @keyframes tt-float{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-16px) rotate(4deg)}}
        @keyframes tt-pulse{0%,100%{box-shadow:0 0 0 0 rgba(255,46,147,.55),0 12px 40px -10px rgba(255,46,147,.8)}50%{box-shadow:0 0 0 16px rgba(255,46,147,0),0 12px 40px -10px rgba(255,46,147,.8)}}
        @keyframes tt-blink{0%,49%{opacity:1}50%,100%{opacity:0}}
        @keyframes tt-g1{0%,90%,100%{opacity:0}91%{opacity:.9;clip-path:inset(8% 0 58% 0)}94%{opacity:.9;clip-path:inset(46% 0 28% 0)}97%{opacity:.9;clip-path:inset(72% 0 4% 0)}}
        @keyframes tt-g2{0%,86%,100%{opacity:0}87%{opacity:.9;clip-path:inset(60% 0 8% 0)}91%{opacity:.9;clip-path:inset(15% 0 52% 0)}95%{opacity:.9;clip-path:inset(34% 0 40% 0)}}
        .tt-blink{animation:tt-blink 1s steps(1) infinite}
        .tt-glitch{position:relative;display:inline-block}
        .tt-glitch::before,.tt-glitch::after{content:attr(data-text);position:absolute;inset:0;pointer-events:none;opacity:0}
        .tt-glitch::before{color:#22D3EE;transform:translate(4px,0);animation:tt-g1 4s infinite steps(1)}
        .tt-glitch::after{color:#FF2E93;transform:translate(-4px,0);animation:tt-g2 3.4s infinite steps(1)}
        .tt-grad{background:linear-gradient(100deg,#FF2E93,#A855F7,#22D3EE,#A855F7,#FF2E93);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:tt-shift 6s linear infinite}
        .tt-gold{background:linear-gradient(100deg,#B8860B,#FFE9A0,#F5C542,#FFF6CF,#B8860B);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:tt-shift 4s linear infinite}
        @media (prefers-reduced-motion:reduce){.tt-anim,.tt-blink,.tt-glitch::before,.tt-glitch::after,.tt-grad,.tt-gold{animation:none!important}}
      `}</style>

      <CursorGlow />
      <motion.div style={{ scaleX: bar }} className="fixed inset-x-0 top-0 z-[60] h-1 origin-left bg-gradient-to-r from-[#FF2E93] via-[#A855F7] to-[#22D3EE]" aria-hidden />

      {/* Nav */}
      <header className="fixed inset-x-0 top-1 z-50 px-3">
        <nav className="mx-auto mt-2 flex max-w-6xl items-center justify-between gap-3 rounded-full border border-white/12 bg-[#07041A]/70 px-4 py-2.5 backdrop-blur-xl sm:px-6" aria-label="TECHITHON'27">
          <a href="#top" className="font-anton text-xl tracking-wide sm:text-2xl">TECHITHON<span className="text-[#F5C542]">&apos;27</span></a>
          <div className="hidden items-center gap-7 text-sm font-semibold text-white/70 md:flex">
            <a href="#challenge" className="transition hover:text-white">Challenge</a>
            <a href="#events" className="transition hover:text-white">Events</a>
            <a href="#prize" className="transition hover:text-white">Prize</a>
            <a href="#games" className="transition hover:text-white">Games</a>
            <a href="#faq" className="transition hover:text-white">FAQ</a>
          </div>
          <button type="button" onClick={register} className="cursor-pointer rounded-full bg-gradient-to-r from-[#FF2E93] to-[#A855F7] px-5 py-2 text-sm font-bold shadow-[0_8px_24px_-8px_#FF2E93] transition hover:scale-105">
            {registered ? "My ticket" : "Register"}
          </button>
        </nav>
      </header>

      {/* Hero */}
      <section id="top" className="relative isolate flex min-h-[100svh] items-center overflow-hidden pt-24 pb-12">
        <CodeRain className="-z-20 opacity-60" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_40%,rgba(168,85,247,.35),transparent_60%),linear-gradient(to_bottom,rgba(7,4,26,.2),#07041A_96%)]" />
        {SPARKS.map(([l, t, d], i) => (
          <span key={i} aria-hidden className="tt-anim absolute -z-10 text-xl text-[#FFE9A0] opacity-0" style={{ left: l, top: t, animation: `tt-twinkle 3s ease-in-out ${d}s infinite` }}>✦</span>
        ))}

        <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 lg:grid-cols-[1.15fr_.85fr] lg:gap-6">
          <div className="text-center lg:text-left">
            <motion.p
              initial={reduce ? false : { opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 rounded-full border border-[#F5C542]/40 bg-[#F5C542]/10 px-4 py-1.5 text-[11px] font-bold tracking-[0.18em] text-[#F5C542] sm:text-xs"
            >
              <span className="relative flex size-2"><span className="tt-anim absolute inline-flex size-full animate-ping rounded-full bg-[#F5C542]" /><span className="relative inline-flex size-2 rounded-full bg-[#F5C542]" /></span>
              ATHARVA UNIVERSITY · 50TH PROJECT FRIDAY
            </motion.p>

            <h1 className="mt-6 font-anton leading-[0.92] tracking-tight">
              <motion.span
                initial={reduce ? false : { opacity: 0, y: 50, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 120, damping: 14, delay: 0.1 }}
                className="tt-glitch tt-grad block text-[clamp(3.2rem,14vw,min(8rem,17svh*2.4))]"
                data-text="TECHITHON"
              >
                TECHITHON
              </motion.span>
              <motion.span
                initial={reduce ? false : { opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.45 }}
                className="tt-gold mt-1 block text-[clamp(2rem,8vw,4.2rem)]"
              >
                &apos;27
              </motion.span>
            </h1>

            <p className="mt-4 text-[clamp(1.05rem,3.2vw,1.6rem)] font-bold uppercase tracking-[0.14em] text-white sm:tracking-[0.2em]">Website Building Competition</p>
            <p className="mx-auto mt-3 min-h-[2.2rem] max-w-xl text-base font-medium text-white/80 sm:text-lg lg:mx-0">
              <Typewriter phrases={HERO_LINES} />
            </p>

            <div className="mt-7 flex flex-wrap justify-center gap-2 text-[13px] font-semibold sm:text-sm lg:justify-start">
              {["📅 Fri · 4 December", "📍 Atharva University, Mumbai", "🌐 Open to ALL students"].map((c) => (
                <span key={c} className="rounded-full border border-white/15 bg-white/[0.06] px-4 py-1.5 backdrop-blur">{c}</span>
              ))}
            </div>

            <div className="mt-6 flex justify-center lg:justify-start"><Countdown /></div>

            <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row lg:justify-start">
              <button type="button" onClick={register} className="tt-anim cursor-pointer rounded-full bg-gradient-to-r from-[#FF2E93] via-[#A855F7] to-[#7C3AED] px-9 py-4 text-base font-extrabold transition hover:scale-105" style={{ animation: "tt-pulse 2.2s ease-in-out infinite" }}>
                {cta}
              </button>
              <a href="#games" className="rounded-full border-2 border-[#22D3EE]/60 px-9 py-4 text-center text-base font-bold text-[#A5F3FC] transition hover:bg-[#22D3EE]/10">🎮 Play a game</a>
            </div>
          </div>

          <CodeWindow />
        </div>
      </section>

      {/* Marquee */}
      <div className="relative z-10 overflow-hidden whitespace-nowrap border-y border-white/10 bg-gradient-to-r from-[#FF2E93]/15 via-[#A855F7]/15 to-[#22D3EE]/15 py-3.5" aria-hidden>
        <div className="tt-anim inline-block font-anton text-lg tracking-[0.2em] text-white/90 sm:text-2xl" style={{ animation: "tt-marquee 28s linear infinite" }}>
          {Array.from({ length: 2 }).map((_, k) => (
            <span key={k}>{"WEBSITE BUILDING ✦ ₹5,000 PRIZE ✦ OPEN TO ALL STUDENTS ✦ 4 DECEMBER ✦ ATHARVA UNIVERSITY ✦ THINK. CREATE. INNOVATE. ✦ ".repeat(3)}</span>
          ))}
        </div>
      </div>

      {/* Challenge */}
      <section id="challenge" className="relative mx-auto max-w-6xl scroll-mt-24 px-5 py-20 sm:py-28">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold tracking-[0.3em] text-[#22D3EE]">THE CHALLENGE</p>
          <h2 className="mt-3 font-anton text-[clamp(2.2rem,7vw,4rem)] leading-none">Build the digital face of <span className="tt-grad">TECHITHON&apos;27</span></h2>
          <p className="mt-4 text-white/70">On the occasion of our 50th Project Friday: showcase your creativity and coding skills. Your website needs all five:</p>
        </Reveal>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CHALLENGE.map((c, i) => (
            <Reveal key={c.title} delay={i * 0.07}>
              <motion.div
                whileHover={reduce ? undefined : { y: -8 }}
                className="group h-full rounded-3xl border border-white/12 bg-gradient-to-b from-white/[0.08] to-white/[0.02] p-6 backdrop-blur transition-colors hover:border-[#A855F7]/60"
              >
                <span className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-[#FF2E93]/30 to-[#22D3EE]/30 text-3xl transition-transform group-hover:scale-110 group-hover:rotate-6">{c.icon}</span>
                <h3 className="mt-5 font-anton text-2xl tracking-wide">{c.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-white/70">{c.text}</p>
                <span className="mt-4 block font-mono text-xs text-[#A855F7]/80">0{i + 1} / 05</span>
              </motion.div>
            </Reveal>
          ))}
          <Reveal delay={0.4}>
            <div className="flex h-full flex-col justify-center rounded-3xl border border-dashed border-[#F5C542]/50 bg-[#F5C542]/[0.06] p-6 text-center">
              <p className="font-anton text-3xl tracking-wide text-[#F5C542]">THINK. CREATE. INNOVATE.</p>
              <p className="mt-2 text-sm text-white/70">Open to all students. Free to join.</p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Events */}
      <section id="events" className="relative scroll-mt-24 bg-gradient-to-b from-transparent via-[#12084A]/50 to-transparent px-5 py-20 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold tracking-[0.3em] text-[#FF2E93]">TECHNICAL EVENTS & COMPETITIONS</p>
            <h2 className="mt-3 font-anton text-[clamp(2.2rem,7vw,4rem)] leading-none">One day. <span className="tt-grad">Six ways to win.</span></h2>
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {EVENTS.map((e, i) => (
              <Reveal key={e.title} delay={(i % 3) * 0.08}>
                <motion.article
                  whileHover={reduce ? undefined : { y: -8 }}
                  className={`relative h-full overflow-hidden rounded-3xl border p-6 ${e.hot ? "border-[#F5C542]/60 bg-gradient-to-br from-[#F5C542]/15 via-[#FF2E93]/10 to-transparent shadow-[0_30px_80px_-30px_#F5C542]" : "border-white/12 bg-white/[0.04]"}`}
                >
                  {e.hot && <span aria-hidden className="tt-anim absolute -right-10 -top-10 size-32 rounded-full bg-[#F5C542]/25 blur-2xl" style={{ animation: "tt-twinkle 3s ease-in-out infinite" }} />}
                  <span className={`inline-block rounded-full px-3 py-1 text-[11px] font-bold tracking-wider ${e.hot ? "bg-[#F5C542] text-[#3a2a00]" : "bg-white/10 text-white/75"}`}>{e.tag}</span>
                  <h3 className="mt-4 font-anton text-[1.7rem] leading-tight tracking-wide">{e.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-white/70">{e.text}</p>
                  <button type="button" onClick={register} className="mt-5 cursor-pointer text-sm font-bold text-[#22D3EE] transition hover:text-white">
                    Join in →
                  </button>
                </motion.article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Prize */}
      <section id="prize" className="relative scroll-mt-24 overflow-hidden px-5 py-20 sm:py-28">
        <div aria-hidden className="absolute left-1/2 top-1/2 -z-10 size-[44rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(245,197,66,.28),transparent_65%)]" />
        <Reveal className="mx-auto max-w-3xl rounded-[2rem] border border-[#F5C542]/50 bg-gradient-to-b from-[#F5C542]/12 to-[#07041A]/60 p-8 text-center shadow-[0_40px_120px_-40px_#F5C542] backdrop-blur sm:p-14">
          <div className="tt-anim text-7xl sm:text-8xl" style={{ animation: "tt-float 4s ease-in-out infinite" }} aria-hidden>🏆</div>
          <p className="mt-4 text-xs font-bold tracking-[0.3em] text-[#F5C542]">THE PRIZE</p>
          <p ref={prizeRef} className="tt-gold mt-2 font-anton text-[clamp(4rem,17vw,9rem)] leading-none tabular-nums">₹{prize.toLocaleString("en-IN")}</p>
          <p className="mt-3 text-lg font-semibold text-[#FFE9A0] sm:text-2xl">for the best website developer</p>
          <p className="mx-auto mt-3 max-w-md text-white/70">Open to ALL students. Build something stunning, make it work, and the title is yours.</p>
          <button type="button" onClick={register} className="mt-8 cursor-pointer rounded-full bg-gradient-to-b from-[#FFE08A] to-[#F5C542] px-9 py-4 text-base font-extrabold text-[#4A1219] shadow-[0_12px_40px_-10px_#F5C542] transition hover:scale-105">
            {registered ? "View my ticket 🎟️" : "I'm in. Register free →"}
          </button>
        </Reveal>
      </section>

      {/* Games */}
      <section id="games" className="relative scroll-mt-24 px-5 py-20 sm:py-28">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold tracking-[0.3em] text-[#22D3EE]">GAMES & ACTIVITIES</p>
          <h2 className="mt-3 font-anton text-[clamp(2.2rem,7vw,4rem)] leading-none">Warm up in the <span className="tt-grad">Game Arena</span></h2>
          <p className="mt-4 text-white/70">Quick games, right here. Set a score, then beat it.</p>
        </Reveal>
        <Reveal delay={0.1} className="mt-10"><Games /></Reveal>
      </section>

      {/* Day plan */}
      <section className="relative mx-auto max-w-4xl px-5 py-20 sm:py-24">
        <Reveal className="text-center">
          <p className="text-xs font-bold tracking-[0.3em] text-[#FF2E93]">FRIDAY · 4 DECEMBER</p>
          <h2 className="mt-3 font-anton text-[clamp(2.2rem,7vw,4rem)] leading-none">The day plan</h2>
        </Reveal>
        <ol className="relative mt-12 space-y-5 border-l-2 pl-7 sm:pl-10" style={{ borderImage: "linear-gradient(to bottom,#FF2E93,#A855F7,#22D3EE) 1" }}>
          {PLAN.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.06}>
              <li className="relative rounded-2xl border border-white/12 bg-white/[0.05] p-5 backdrop-blur">
                <span aria-hidden className="absolute -left-[2.35rem] top-6 size-4 rounded-full bg-[#07041A] ring-4 ring-[#A855F7] sm:-left-[3.1rem]" />
                <span className="font-mono text-xs font-bold tracking-wider text-[#22D3EE]">{p.time}</span>
                <h3 className="mt-1 font-anton text-2xl tracking-wide">{p.title}</h3>
                <p className="mt-1 text-[15px] text-white/70">{p.text}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* Atharva University */}
      <section className="relative mx-auto max-w-6xl px-5 py-16 sm:py-24">
        <Reveal className="overflow-hidden rounded-[2rem] border border-[#9F343E]/60 bg-gradient-to-br from-[#7C282F]/55 via-[#3b0f18]/70 to-[#12084A]/60 p-8 shadow-[0_40px_100px_-40px_#9F343E] sm:p-14">
          <div className="grid items-center gap-10 md:grid-cols-[auto_1fr]">
            <div className="relative mx-auto">
              <motion.div animate={reduce ? undefined : { rotate: [0, 360] }} transition={{ duration: 40, repeat: Infinity, ease: "linear" }} aria-hidden className="absolute -inset-5 rounded-full border-2 border-dashed border-[#F5C542]/50" />
              <div className="relative size-40 overflow-hidden rounded-full bg-white p-3 shadow-[0_0_60px_-10px_#F5C542] sm:size-52">
                <Image src="/campuses/atharva-university-emblem.png" alt="Atharva University emblem" fill sizes="208px" className="object-contain p-3" />
              </div>
            </div>
            <div className="text-center md:text-left">
              <p className="text-xs font-bold tracking-[0.3em] text-[#F5C542]">HOSTED BY</p>
              <h2 className="mt-2 font-anton text-[clamp(2.2rem,6vw,3.8rem)] leading-none">Atharva University, Mumbai</h2>
              <p className="mt-3 text-lg font-semibold text-[#FFE9A0]">27 years of legacy, now transforming into university.</p>
              <p className="mt-3 max-w-xl text-white/75 md:max-w-none">TECHITHON&apos;27 marks the 50th Project Friday, where students innovate, create and present. Come build with us at Malad West, Mumbai.</p>
              <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row md:justify-start">
                <a href="https://atharvauniversity.org" target="_blank" rel="noopener noreferrer" className="rounded-full bg-gradient-to-b from-[#FFE08A] to-[#F5C542] px-7 py-3 text-center font-bold text-[#4A1219] transition hover:scale-105">Visit atharvauniversity.org ↗</a>
                <Link href="/colleges/atharva-university" className="rounded-full border-2 border-[#F5C542]/60 px-7 py-3 text-center font-bold text-[#FFE9A0] transition hover:bg-[#F5C542]/10">See the campus page</Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Register */}
      <section id="register" className="relative mx-auto max-w-4xl scroll-mt-24 px-5 py-16 sm:py-24">
        <Reveal className="rounded-[2rem] border border-white/15 bg-gradient-to-br from-[#FF2E93]/15 via-[#A855F7]/15 to-[#22D3EE]/15 p-8 text-center backdrop-blur sm:p-14">
          <p className="text-xs font-bold tracking-[0.3em] text-[#22D3EE]">FEST REGISTRATION</p>
          <h2 className="mt-3 font-anton text-[clamp(2.2rem,7vw,4rem)] leading-none">{registered ? "You're in! 🎉" : "Get your ticket in under a minute"}</h2>
          <div className="mx-auto mt-8 grid max-w-xl gap-3 text-left sm:grid-cols-3">
            {[["1", "Sign in", "with Google"], ["2", "Confirm", "your details"], ["3", "Get ticket", "with a QR code"]].map(([n, t, s]) => (
              <div key={n} className="rounded-2xl border border-white/12 bg-black/25 p-4">
                <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-[#FF2E93] to-[#A855F7] text-sm font-bold">{n}</span>
                <p className="mt-2 font-bold">{t}</p>
                <p className="text-sm text-white/65">{s}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-2 text-sm font-semibold">
            {["Free", "No seat limit", "Open to ALL students"].map((c) => <span key={c} className="rounded-full bg-white/10 px-4 py-1.5">✓ {c}</span>)}
          </div>
          <button type="button" onClick={register} className="tt-anim mt-8 cursor-pointer rounded-full bg-gradient-to-r from-[#FF2E93] via-[#A855F7] to-[#7C3AED] px-10 py-4 text-lg font-extrabold transition hover:scale-105" style={{ animation: "tt-pulse 2.2s ease-in-out infinite" }}>
            {cta}
          </button>
          {!event && <p className="mt-3 text-sm text-white/60">Registration opens soon.</p>}
          <p className="mt-4 text-sm text-white/60">Event details also on <Link href="/events/techithon-27" className="font-semibold text-[#22D3EE] underline underline-offset-4">CollegeEvent</Link>.</p>
        </Reveal>
      </section>

      {/* FAQ */}
      <section id="faq" className="relative mx-auto max-w-3xl scroll-mt-24 px-5 pb-20 sm:pb-28">
        <Reveal className="text-center"><h2 className="font-anton text-[clamp(2.2rem,7vw,3.6rem)] leading-none">Quick answers</h2></Reveal>
        <div className="mt-8 space-y-3">
          {FAQ.map((f, i) => {
            const open = faq === i;
            return (
              <Reveal key={f.q} delay={i * 0.05}>
                <div className="overflow-hidden rounded-2xl border border-white/12 bg-white/[0.04]">
                  <button type="button" aria-expanded={open} onClick={() => setFaq(open ? null : i)} className="flex w-full cursor-pointer items-center justify-between gap-4 p-5 text-left font-bold">
                    {f.q}
                    <motion.span animate={{ rotate: open ? 45 : 0 }} className="text-2xl text-[#FF2E93]" aria-hidden>+</motion.span>
                  </button>
                  <motion.div initial={false} animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }} className="overflow-hidden">
                    <p className="px-5 pb-5 text-[15px] leading-relaxed text-white/70">{f.a}</p>
                  </motion.div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      <footer className="relative border-t border-white/10 px-5 py-10 text-center text-sm text-white/55">
        <p className="font-anton text-2xl tracking-wide text-white">TECHITHON<span className="text-[#F5C542]">&apos;27</span></p>
        <p className="mt-2">Website Building Competition · Atharva University, Mumbai · Friday 4 December</p>
        <p className="mt-1">Think. Create. Innovate.</p>
        <p className="mt-4"><Link href="/" className="underline underline-offset-4 hover:text-white">CollegeEvent</Link> · <Link href="/colleges/atharva-university" className="underline underline-offset-4 hover:text-white">Atharva University</Link></p>
      </footer>

      {event && (
        <RegistrationWizard
          isOpen={wizardOpen}
          onClose={() => { setWizardOpen(false); router.replace(PATH); router.refresh(); }}
          event={event}
          initialProfile={profile}
          quick
        />
      )}
    </div>
  );
}

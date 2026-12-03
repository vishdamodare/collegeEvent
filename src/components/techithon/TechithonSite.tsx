"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { signInWithGoogle } from "@/lib/auth-client";
import { RegistrationWizard, type WizardProfile } from "@/components/shared/RegistrationWizard";
import { Games } from "@/components/techithon/Games";

/*
 * Palette comes from the Atharva University crest: oxblood/maroon (ribbon), gold (laurels), navy (shield), plus a cool chalk.
 * maroon-900 #3A0B15 · maroon-700 #7C282F · gold #E8B63D · gold-light #F6D987 · navy #14264F · navy-deep #0E1B3A · chalk #F2F3F7
 */

/* ──────────────── Content (edit here) ──────────────── */

const FEST_START = new Date("2026-12-04T10:00:00+05:30").getTime();
const PATH = "/techithon-27";

// The brief, as a checklist a builder can tick off
const BRIEF = [
  { title: "A classy, attractive homepage", text: "Put the most effort into the front page. It is the first thing everyone sees." },
  { title: "A working fest registration system", text: "People can sign up for TECHITHON'27 and get confirmation. It has to actually work." },
  { title: "Games and interactive activities", text: "Give visitors something to play with, not only something to read." },
  { title: "Technical events, competitions and details", text: "List what is happening, who can join and what to expect." },
  { title: "Promotion of Atharva University and TECHITHON'27", text: "Show off the university and the fest." },
];

// Placeholder line-up: replace with the real events and details
const EVENTS = [
  { title: "Website Building Competition", text: "Build the digital face of TECHITHON'27. The best website developer wins ₹5,000.", format: "Solo or team, open to all students", hot: true },
  { title: "Bug Bounty Blitz", text: "Find and fix the bugs in a broken web app before time runs out.", format: "Solo, open to all students" },
  { title: "UI Showdown", text: "Redesign one screen in 30 minutes. The best design wins.", format: "Solo, open to all students" },
  { title: "Code Relay", text: "Each teammate solves one stage, then passes the baton on.", format: "Teams, open to all students" },
  { title: "Tech Quiz", text: "Fast questions on the web, AI and computer science.", format: "Solo, open to all students" },
  { title: "Game Arena", text: "Play the TECHITHON games and set a score to beat.", format: "Drop in any time" },
];

const PLAN = [
  { time: "10:00 AM", title: "Kick-off", text: "We open at Atharva University, Mumbai." },
  { time: "After kick-off", title: "Build sprint", text: "Teams and solo developers build their TECHITHON'27 websites." },
  { time: "During the build", title: "Games and events", text: "Quizzes, mini-games and the technical events run alongside." },
  { time: "Later in the day", title: "Demos and judging", text: "Every site is shown live and judged on design and function." },
  { time: "To close", title: "Winner announced", text: "The best website developer takes home ₹5,000." },
];

const FAQ = [
  { q: "Who can take part?", a: "Every student, from any college. TECHITHON'27 is open to all students." },
  { q: "What does it cost?", a: "Nothing. Registration is free and there is no limit on seats." },
  { q: "How do I register?", a: "Tap Register, sign in with Google and confirm your details. Your ticket, with a QR code, is ready in under a minute." },
  { q: "What do I need to build?", a: "A website for TECHITHON'27 with a classy homepage, a working registration system, games and interactive activities, event details, and promotion of Atharva University and TECHITHON'27." },
  { q: "What is the prize?", a: "The best website developer wins a prize worth ₹5,000." },
];

/* ──────────────── Pieces ──────────────── */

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
  if (c?.over) return <p className="tt-display text-4xl font-extrabold text-[#E8B63D]">It is happening now.</p>;
  const units: [string, number | null][] = [["days", c?.d ?? null], ["hours", c?.h ?? null], ["minutes", c?.m ?? null], ["seconds", c?.s ?? null]];
  return (
    <div role="timer" aria-label="Time until TECHITHON'27 starts">
      <p className="text-sm text-[#F2F3F7]/70">Starts in</p>
      <div className="mt-2 flex items-end gap-5 sm:gap-8">
        {units.map(([label, v]) => (
          <div key={label}>
            <div className="tt-display text-[clamp(2.6rem,8vw,4.6rem)] font-extrabold leading-[0.9] tabular-nums text-[#F2F3F7]">{v === null ? "--" : String(v).padStart(2, "0")}</div>
            <div className="mt-1 text-xs text-[#F2F3F7]/60">{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 20 20" className="size-4" aria-hidden="true"><path d="M4 10.5l4 4 8-9" fill="none" stroke="#3A0B15" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
  );
}

/** The brief as a real checklist: tick off each requirement as you plan your build. */
function Checklist({ onRegister }: { onRegister: () => void }) {
  const [done, setDone] = useState<boolean[]>(() => BRIEF.map(() => false));
  const count = done.filter(Boolean).length;
  return (
    <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:gap-16">
      <ul className="divide-y divide-[#14264F]/15 border-y border-[#14264F]/15">
        {BRIEF.map((b, i) => (
          <li key={b.title}>
            <button
              type="button"
              role="checkbox"
              aria-checked={done[i]}
              onClick={() => setDone((d) => d.map((v, k) => (k === i ? !v : v)))}
              className="group flex w-full cursor-pointer items-start gap-4 py-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14264F]"
            >
              <span className={`mt-1 grid size-7 shrink-0 place-items-center rounded-[4px] border-2 transition-colors ${done[i] ? "border-[#E8B63D] bg-[#E8B63D]" : "border-[#14264F] bg-white group-hover:bg-[#E8B63D]/30"}`}>
                {done[i] && <Check />}
              </span>
              <span>
                <span className={`block text-lg font-bold ${done[i] ? "text-[#14264F]/45 line-through decoration-2" : "text-[#14264F]"}`}>{b.title}</span>
                <span className="mt-1 block text-[15px] leading-relaxed text-[#14264F]/75">{b.text}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="self-start rounded-md bg-[#14264F] p-7 text-[#F2F3F7] lg:sticky lg:top-28">
        <p className="tt-display text-7xl font-extrabold leading-none tabular-nums text-[#E8B63D]">{count} <span className="text-3xl text-[#F2F3F7]/70">of {BRIEF.length}</span></p>
        <p className="mt-3 text-[15px] leading-relaxed text-[#F2F3F7]/80">
          {count === BRIEF.length ? "That is the whole brief. Register to enter, then start building." : "Tick each one as you plan your build. Your website needs all five."}
        </p>
        {count === BRIEF.length && (
          <button type="button" onClick={onRegister} className="mt-5 cursor-pointer rounded-md bg-[#E8B63D] px-6 py-3 font-bold text-[#3A0B15] transition hover:bg-[#F6D987] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2F3F7]">
            Register free
          </button>
        )}
      </div>
    </div>
  );
}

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
  const [wizardOpen, setWizardOpen] = useState(autoOpen && isStudent && !registered);
  // null: the opening "styles loading" sequence is running by itself (pure CSS). true/false: the visitor flipped the switch.
  const [rawView, setRawView] = useState<boolean | null>(null);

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

  const rawClass = rawView === null ? "tt-intro" : rawView ? "tt-raw-show" : "tt-raw-hide";
  const btn = "cursor-pointer rounded-md px-6 py-3 font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2";

  return (
    <div className="tt relative min-h-screen overflow-x-clip bg-[#F2F3F7] text-[#14264F]">
      <style>{`
        .tt-raw{position:absolute;inset:0;z-index:30;overflow:hidden;background:#fff;color:#000;font-family:"Times New Roman",Times,serif;padding:92px 18px 18px;font-size:16px;line-height:1.2}
        .tt-raw a{color:#0000ee;text-decoration:underline}
        .tt-raw h1,.tt-raw h2{font-family:"Times New Roman",Times,serif!important;letter-spacing:normal!important;text-transform:none!important;line-height:1.2!important;color:#000!important}
        .tt-raw h1{font-size:2em;font-weight:700;margin:.67em 0}
        .tt-raw h2{font-size:1.5em;font-weight:700;margin:.83em 0}
        .tt-raw p{margin:1em 0}
        .tt-raw ul{list-style:disc;padding-left:40px;margin:1em 0}
        .tt-raw-hide{visibility:hidden;opacity:0}
        .tt-raw-show{visibility:visible;opacity:1}
        .tt-intro{animation:tt-unstyle 3.4s cubic-bezier(.7,0,.2,1) both}
        @keyframes tt-unstyle{0%,58%{clip-path:inset(0 0 0 0);visibility:visible}99%{clip-path:inset(100% 0 0 0);visibility:visible}100%{clip-path:inset(100% 0 0 0);visibility:hidden}}
        @keyframes tt-blink{0%,49%{opacity:1}50%,100%{opacity:0}}
        .tt-blink{animation:tt-blink 1s steps(1) infinite}
        @media (prefers-reduced-motion:reduce){.tt-intro{animation:none;visibility:hidden}.tt-blink{animation:none}}
        details > summary{list-style:none}
        details > summary::-webkit-details-marker{display:none}
      `}</style>

      {/* Nav */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-[#E8B63D]/30 bg-[#3A0B15]">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3" aria-label="TECHITHON'27">
          <a href="#top" className="tt-display text-3xl font-extrabold leading-none text-[#F2F3F7]">TECHITHON<span className="text-[#E8B63D]">&apos;27</span></a>
          <div className="hidden items-center gap-7 text-sm font-semibold text-[#F2F3F7]/75 md:flex">
            <a href="#brief" className="hover:text-[#E8B63D]">The brief</a>
            <a href="#events" className="hover:text-[#E8B63D]">Events</a>
            <a href="#prize" className="hover:text-[#E8B63D]">Prize</a>
            <a href="#games" className="hover:text-[#E8B63D]">Games</a>
            <a href="#faq" className="hover:text-[#E8B63D]">Questions</a>
          </div>
          <button type="button" onClick={register} className={`${btn} !px-5 !py-2 bg-[#E8B63D] text-sm text-[#3A0B15] hover:bg-[#F6D987] focus-visible:outline-[#F2F3F7]`}>
            {registered ? "My ticket" : "Register"}
          </button>
        </nav>
      </header>

      {/* Hero: starts as an unstyled page, then the "CSS" loads */}
      <section id="top" className="relative flex min-h-[100svh] items-center overflow-hidden bg-[#3A0B15] pt-24 pb-14 text-[#F2F3F7]">
        {/* The raw page. Hidden from assistive tech; the styled content below is the real one. */}
        <div aria-hidden className={`tt-raw ${rawClass}`}>
          <h1>TECHITHON&apos;27</h1>
          <h2>Website Building Competition</h2>
          <p>Atharva University, Mumbai. Friday, 4 December.</p>
          <ul>
            <li>Open to all students</li>
            <li>Free registration</li>
            <li>Prize: Rs. 5,000</li>
          </ul>
          <p><a href="#register">Register</a> | <a href="#games">Games</a> | <a href="#events">Events</a></p>
          <p style={{ color: "#666" }}>Loading styles.css<span className="tt-blink">_</span></p>
        </div>

        <button
          type="button"
          onClick={() => setRawView((v) => !(v ?? false))}
          aria-pressed={rawView === true}
          className="absolute bottom-4 right-4 z-40 cursor-pointer rounded-md border-2 border-[#3A0B15] bg-[#F2F3F7] px-4 py-2 text-sm font-bold text-[#3A0B15] shadow-[3px_3px_0_#E8B63D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B63D]"
        >
          {rawView ? "Turn CSS back on" : "View without CSS"}
        </button>

        <div className="mx-auto w-full max-w-6xl px-5">
          <p className="text-lg font-semibold text-[#F6D987]">Atharva University&apos;s 50th Project Friday presents</p>
          <h1 className="tt-display mt-2 text-[clamp(4rem,17.5vw,13.5rem)] font-black leading-[0.82] text-[#E8B63D] [text-shadow:5px_5px_0_#7C282F]">
            TECHITHON&apos;27
          </h1>
          <div className="mt-8 grid items-end gap-10 lg:grid-cols-[1fr_auto]">
            <div>
              <p className="max-w-xl text-[clamp(1.25rem,2.6vw,1.75rem)] font-semibold leading-snug">
                Build the website for the fest. The best website developer wins ₹5,000.
              </p>
              <p className="mt-3 max-w-xl text-base leading-relaxed text-[#F2F3F7]/80">
                Friday 4 December at Atharva University, Mumbai. Free, and open to all students.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                <button type="button" onClick={register} className={`${btn} bg-[#E8B63D] px-9 py-4 text-lg text-[#3A0B15] hover:bg-[#F6D987] focus-visible:outline-[#F2F3F7]`}>
                  {registered ? "View my ticket" : "Register free"}
                </button>
                <a href="#games" className="text-base font-semibold text-[#F2F3F7] underline decoration-[#E8B63D] decoration-2 underline-offset-8 hover:text-[#E8B63D]">Play a game first</a>
              </div>
              <div className="mt-10"><Countdown /></div>
            </div>
            <div className="hidden w-44 overflow-hidden rounded-full bg-white p-4 shadow-[8px_8px_0_#E8B63D] lg:mb-16 lg:mr-6 lg:block">
              <div className="relative aspect-square w-full">
                <Image src="/campuses/atharva-university-emblem.png" alt="Atharva University emblem" fill sizes="176px" className="object-contain" priority />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* The brief */}
      <section id="brief" className="scroll-mt-16 px-5 py-20 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <h2 className="tt-display max-w-3xl text-[clamp(2.6rem,7vw,5rem)] font-extrabold leading-[0.95]">What your website must do</h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#14264F]/80">
            This is the brief for the website building competition. Build the digital face of TECHITHON&apos;27 and show off your creativity and coding skills.
          </p>
          <div className="mt-12"><Checklist onRegister={register} /></div>
        </div>
      </section>

      {/* Events */}
      <section id="events" className="scroll-mt-16 bg-[#14264F] px-5 py-20 text-[#F2F3F7] sm:py-28">
        <div className="mx-auto max-w-6xl">
          <h2 className="tt-display max-w-3xl text-[clamp(2.6rem,7vw,5rem)] font-extrabold leading-[0.95]">Events and competitions</h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#F2F3F7]/80">Everything below is free and open to all students.</p>
          <ul className="mt-12 border-t-2 border-[#F2F3F7]/25">
            {EVENTS.map((e) => (
              <li key={e.title} className={`border-b border-[#F2F3F7]/25 ${e.hot ? "bg-[#E8B63D] text-[#3A0B15]" : ""}`}>
                <div className="grid items-center gap-x-8 gap-y-2 px-3 py-6 sm:px-6 md:grid-cols-[1.1fr_1.4fr_auto]">
                  <div>
                    <h3 className="tt-display text-3xl font-extrabold leading-tight sm:text-4xl">{e.title}</h3>
                    <p className={`mt-1 text-sm font-semibold ${e.hot ? "text-[#3A0B15]/80" : "text-[#E8B63D]"}`}>{e.hot ? "The main competition, ₹5,000 prize" : e.format}</p>
                  </div>
                  <p className={`text-[15px] leading-relaxed ${e.hot ? "text-[#3A0B15]/90" : "text-[#F2F3F7]/80"}`}>{e.text}</p>
                  <button type="button" onClick={register} className={`cursor-pointer justify-self-start rounded-md border-2 px-5 py-2 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 md:justify-self-end ${e.hot ? "border-[#3A0B15] text-[#3A0B15] hover:bg-[#3A0B15] hover:text-[#E8B63D] focus-visible:outline-[#3A0B15]" : "border-[#F2F3F7]/60 text-[#F2F3F7] hover:border-[#E8B63D] hover:bg-[#E8B63D] hover:text-[#3A0B15] focus-visible:outline-[#E8B63D]"}`}>
                    Join
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Prize */}
      <section id="prize" className="scroll-mt-16 overflow-hidden bg-[#E8B63D] px-5 py-16 text-[#3A0B15] sm:py-24">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-xl font-bold sm:text-2xl">The best website developer wins</h2>
          <p className="tt-display mb-10 mt-5 text-[clamp(6rem,30vw,22rem)] font-black leading-[0.8]">₹5,000</p>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <p className="max-w-md text-lg font-semibold leading-snug">Open to all students. Build something that works and looks good, and the prize is yours.</p>
            <button type="button" onClick={register} className={`${btn} bg-[#3A0B15] px-8 text-[#F2F3F7] hover:bg-[#7C282F] focus-visible:outline-[#3A0B15]`}>
              {registered ? "View my ticket" : "Register free"}
            </button>
          </div>
        </div>
      </section>

      {/* Games */}
      <section id="games" className="scroll-mt-16 bg-[#3A0B15] px-5 py-20 text-[#F2F3F7] sm:py-28">
        <div className="mx-auto max-w-6xl">
          <h2 className="tt-display max-w-3xl text-[clamp(2.6rem,7vw,5rem)] font-extrabold leading-[0.95]">Play while you wait</h2>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-[#F2F3F7]/80">Two quick games, right here. Set a score, then beat it.</p>
          <div className="mt-12"><Games /></div>
        </div>
      </section>

      {/* The day */}
      <section className="px-5 py-20 sm:py-28">
        <div className="mx-auto max-w-4xl">
          <h2 className="tt-display text-[clamp(2.6rem,7vw,5rem)] font-extrabold leading-[0.95]">The day, Friday 4 December</h2>
          <ol className="mt-12 border-t-2 border-[#14264F]">
            {PLAN.map((p, i) => (
              <li key={p.title} className="grid grid-cols-[3.5rem_1fr] gap-x-5 border-b border-[#14264F]/20 py-6 sm:grid-cols-[5rem_1fr_auto]">
                <span className="tt-display text-5xl font-black leading-none text-[#7C282F] sm:text-6xl">{i + 1}</span>
                <div>
                  <h3 className="text-xl font-bold">{p.title}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-[#14264F]/75">{p.text}</p>
                </div>
                <p className="col-start-2 mt-2 text-sm font-semibold text-[#7C282F] sm:col-start-3 sm:mt-1 sm:self-start sm:text-right">{p.time}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Atharva University */}
      <section className="bg-[#7C282F] px-5 py-20 text-[#F2F3F7] sm:py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-[auto_1fr] md:gap-16">
          <div className="mx-auto w-44 overflow-hidden rounded-full bg-white p-4 shadow-[8px_8px_0_#E8B63D] sm:w-56">
            <div className="relative aspect-square w-full">
              <Image src="/campuses/atharva-university-emblem.png" alt="Atharva University emblem" fill sizes="224px" className="object-contain" />
            </div>
          </div>
          <div>
            <h2 className="tt-display text-[clamp(2.6rem,7vw,5rem)] font-extrabold leading-[0.95]">Hosted by Atharva University, Mumbai</h2>
            <p className="mt-4 max-w-xl text-xl font-semibold leading-snug text-[#F6D987]">27 years of legacy, now transforming into a university.</p>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-[#F2F3F7]/85">TECHITHON&apos;27 is part of the 50th Project Friday, where students innovate, create and present. Come and build with us in Malad West.</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-3">
              <a href="https://atharvauniversity.org" target="_blank" rel="noopener noreferrer" className={`${btn} bg-[#E8B63D] text-[#3A0B15] hover:bg-[#F6D987] focus-visible:outline-[#F2F3F7]`}>Visit atharvauniversity.org</a>
              <Link href="/colleges/atharva-university" className="font-semibold underline decoration-[#E8B63D] decoration-2 underline-offset-8 hover:text-[#E8B63D]">See the campus page</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Register: a ticket stub */}
      <section id="register" className="scroll-mt-16 bg-[#14264F] px-5 py-20 sm:py-28">
        <div className="relative mx-auto max-w-4xl overflow-hidden rounded-lg bg-[#F2F3F7] text-[#14264F] md:flex">
          <div className="flex-1 p-8 sm:p-12">
            <p className="text-sm font-semibold text-[#7C282F]">{registered ? "You are registered" : "Admit one student"}</p>
            <h2 className="tt-display mt-2 text-[clamp(2.6rem,7vw,4.6rem)] font-black leading-[0.9]">TECHITHON&apos;27</h2>
            <p className="mt-2 text-lg font-bold">Website Building Competition</p>
            <dl className="mt-6 grid gap-x-8 gap-y-3 text-[15px] sm:grid-cols-2">
              <div><dt className="text-[#14264F]/60">When</dt><dd className="font-bold">Friday 4 December, 10:00 AM</dd></div>
              <div><dt className="text-[#14264F]/60">Where</dt><dd className="font-bold">Atharva University, Mumbai</dd></div>
              <div><dt className="text-[#14264F]/60">Entry</dt><dd className="font-bold">Free, no limit on seats</dd></div>
              <div><dt className="text-[#14264F]/60">Who</dt><dd className="font-bold">All students</dd></div>
            </dl>
          </div>
          <div className="relative flex flex-col justify-center border-t-2 border-dashed border-[#14264F]/40 p-8 sm:p-12 md:w-72 md:border-l-2 md:border-t-0">
            <span aria-hidden className="absolute -top-3 left-0 hidden size-6 -translate-x-1/2 rounded-full bg-[#14264F] md:block" />
            <span aria-hidden className="absolute -bottom-3 left-0 hidden size-6 -translate-x-1/2 rounded-full bg-[#14264F] md:block" />
            <span aria-hidden className="absolute -left-3 top-0 size-6 -translate-y-1/2 rounded-full bg-[#14264F] md:hidden" />
            <span aria-hidden className="absolute -right-3 top-0 size-6 -translate-y-1/2 rounded-full bg-[#14264F] md:hidden" />
            <ol className="mb-6 space-y-1 text-[15px] text-[#14264F]/80">
              <li>1. Sign in with Google</li>
              <li>2. Confirm your details</li>
              <li>3. Get your QR ticket</li>
            </ol>
            <button type="button" onClick={register} className={`${btn} bg-[#7C282F] py-4 text-lg text-[#F2F3F7] hover:bg-[#3A0B15] focus-visible:outline-[#7C282F]`}>
              {registered ? "View my ticket" : "Register free"}
            </button>
            {!event && <p className="mt-3 text-sm text-[#14264F]/70">Registration opens soon.</p>}
          </div>
        </div>
        <p className="mx-auto mt-6 max-w-4xl text-center text-sm text-[#F2F3F7]/70">
          The same event is listed on <Link href="/events/techithon-27" className="font-semibold text-[#E8B63D] underline underline-offset-4">CollegeEvent</Link>.
        </p>
      </section>

      {/* Questions */}
      <section id="faq" className="scroll-mt-16 px-5 py-20 sm:py-28">
        <div className="mx-auto max-w-3xl">
          <h2 className="tt-display text-[clamp(2.6rem,7vw,5rem)] font-extrabold leading-[0.95]">Questions</h2>
          <div className="mt-10 border-t-2 border-[#14264F]">
            {FAQ.map((f, i) => (
              <details key={f.q} open={i === 0} className="group border-b border-[#14264F]/20">
                <summary className="flex cursor-pointer items-center justify-between gap-4 py-5 text-lg font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14264F]">
                  {f.q}
                  <span aria-hidden className="tt-display text-3xl font-black text-[#7C282F] transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="pb-5 pr-10 text-[15px] leading-relaxed text-[#14264F]/80">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <footer className="bg-[#3A0B15] px-5 py-10 text-center text-sm text-[#F2F3F7]/70">
        <p className="tt-display text-3xl font-extrabold text-[#F2F3F7]">TECHITHON<span className="text-[#E8B63D]">&apos;27</span></p>
        <p className="mt-2">Website Building Competition at Atharva University, Mumbai. Friday 4 December.</p>
        <p className="mt-4"><Link href="/" className="underline underline-offset-4 hover:text-[#E8B63D]">CollegeEvent</Link> and <Link href="/colleges/atharva-university" className="underline underline-offset-4 hover:text-[#E8B63D]">Atharva University</Link></p>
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

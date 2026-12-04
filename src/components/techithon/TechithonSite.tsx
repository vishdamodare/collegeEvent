"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ElasticTitle } from "@/components/techithon/Elastic";
import { Games } from "@/components/techithon/Games";
import { TiltCard } from "@/components/techithon/Ticket";
import { Cinema, Desktop } from "@/components/techithon/Showpieces";
import { ClickBurst, Playground, ScrollSkew } from "@/components/techithon/Playground";

/* ──────────────── Palettes (the Remix button cycles them) ──────────────── */
/* a: hero and games · b: loud accent · c: sun · d: dark · pop/sun: accents · hl: highlight on the hero */

type Palette = { name: string; v: Record<string, string> };
const PALETTES: Palette[] = [
  { name: "Cobalt", v: { "--a": "#2B3CFF", "--a-ink": "#F6F4EC", "--b": "#FF5A2D", "--b-ink": "#111218", "--c": "#FFC21F", "--c-ink": "#111218", "--d": "#111218", "--d-ink": "#F6F4EC", "--paper": "#F4F3EE", "--ink": "#111218", "--pop": "#FF5A2D", "--sun": "#FFC21F", "--hl": "#FFC21F" } },
  { name: "Marigold", v: { "--a": "#FFBE0B", "--a-ink": "#15110A", "--b": "#FB5607", "--b-ink": "#15110A", "--c": "#3A86FF", "--c-ink": "#0B1020", "--d": "#15110A", "--d-ink": "#FBF8F1", "--paper": "#FBF8F1", "--ink": "#15110A", "--pop": "#FB5607", "--sun": "#FFBE0B", "--hl": "#15110A" } },
  { name: "Mint", v: { "--a": "#0B7A5C", "--a-ink": "#F2FFF9", "--b": "#F9D342", "--b-ink": "#12201A", "--c": "#FF8FA3", "--c-ink": "#2A0B14", "--d": "#0D1F1A", "--d-ink": "#F2FFF9", "--paper": "#F3F7F4", "--ink": "#0D1F1A", "--pop": "#FF8FA3", "--sun": "#F9D342", "--hl": "#F9D342" } },
  { name: "Crest", v: { "--a": "#3A0B15", "--a-ink": "#F2F3F7", "--b": "#E8B63D", "--b-ink": "#3A0B15", "--c": "#14264F", "--c-ink": "#F2F3F7", "--d": "#7C282F", "--d-ink": "#F2F3F7", "--paper": "#F2F3F7", "--ink": "#14264F", "--pop": "#E8B63D", "--sun": "#E8B63D", "--hl": "#E8B63D" } },
];

/* ──────────────── Content (edit here) ──────────────── */

const FEST_START = new Date("2026-12-04T10:00:00+05:30").getTime();
// ponytail: no end time in the DB; "live" until midnight IST on the day, then "that's a wrap"
const FEST_END = new Date("2026-12-14T00:00:00+05:30").getTime();
const PATH = "/techithon-27";

// The TECHITHON innovation journey, as published on atharvauniversity.org/ieee-techithon-2026. Each stage is a card in the stack.
const JOURNEY = [
  { title: "Concept Creation", text: "Every project starts as an idea: a problem worth solving, sketched out and talked through.", tone: "a", glyph: "circle" },
  { title: "Prototype", text: "The idea becomes something you can hold, test and break, then fix.", tone: "c", glyph: "square" },
  { title: "Development", text: "Prototypes grow into working builds in AI, robotics, IoT, cyber security and more.", tone: "b", glyph: "triangle" },
  { title: "Presentation", text: "Teams show their work to visitors, mentors and experts at the exhibition.", tone: "d", glyph: "plus" },
  { title: "Recognition", text: "Outstanding innovations are celebrated and recognised.", tone: "a", glyph: "arc" },
] as const;

// The flagship (from the competition brief) plus TECHITHON's own categories, from atharvauniversity.org/ieee-techithon-2026
const EVENTS = [
  { title: "Website Building Competition", text: "Build the digital face of TECHITHON'27. Show off your creativity and coding skills.", format: "Open to all students", tone: "c", hot: true },
  { title: "Project Exhibition", text: "Innovative projects, prototypes and engineering solutions, shown by the people who built them.", format: "Part of TECHITHON", tone: "a", hot: false },
  { title: "Expert Sessions", text: "Interactive sessions, workshops and technical discussions with mentors and experts.", format: "Part of TECHITHON", tone: "b", hot: false },
  { title: "Technology Showcase", text: "AI, robotics, IoT, cyber security and more, up close.", format: "Part of TECHITHON", tone: "paper", hot: false },
  { title: "Industry Networking", text: "Meet people from the industry and the teams behind the projects.", format: "Part of TECHITHON", tone: "a", hot: false },
  { title: "Awards and Recognition", text: "Outstanding innovations are celebrated and recognised.", format: "Part of TECHITHON", tone: "c", hot: false },
] as const;

// IEEE TECHITHON 2026 (28 to 30 January 2026), as published on atharvauniversity.org/ieee-techithon-2026
const LAST_EDITION = [
  { n: "108+", label: "projects" },
  { n: "2000+", label: "participants" },
  { n: "3", label: "days of innovation" },
  { n: "150+", label: "mentors and experts" },
];
const DOMAINS = ["Artificial Intelligence", "Machine Learning", "Robotics", "Internet of Things", "Cyber Security", "Cloud Computing", "Automation", "Data Science"];

const PLAN = [
  { time: "10:00 AM", title: "Kick-off", text: "We open at Atharva University, Mumbai." },
  { time: "After kick-off", title: "Build sprint", text: "Teams and solo developers build their TECHITHON'27 websites." },
  { time: "During the build", title: "Games and events", text: "Quizzes, mini-games and the technical events run alongside." },
  { time: "Later in the day", title: "Demos and judging", text: "Every site is shown live and judged on design and function." },
  { time: "To close", title: "Winner announced", text: "The best website developer is announced." },
];

const FAQ = [
  { q: "Who can take part?", a: "Every student, from any college. TECHITHON'27 is open to all students." },
  { q: "What does it cost?", a: "Nothing. Registration is free and there is no limit on seats." },
  { q: "How do I register?", a: "Tap Register, sign in with Google and confirm your details. Your ticket, with a QR code, is ready in under a minute." },
  { q: "What do I need to build?", a: "A website for TECHITHON'27 with a classy homepage, a working registration system, games and interactive activities, event details, and promotion of Atharva University and TECHITHON'27." },
];

const MARQUEE = ["Website Building Competition", ...DOMAINS];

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
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60, over: s === 0, ended: now >= FEST_END };
}

function Countdown({ label = false }: { label?: boolean }) {
  const c = useCountdown(FEST_START);
  if (c?.ended) return <p className="tt-display tt-wide text-[clamp(1.3rem,2.2vw,1.8rem)] leading-tight">That&apos;s a wrap. Thank you, Mumbai.</p>;
  if (c?.over) {
    return (
      <p className="inline-flex items-center gap-3 rounded-full bg-[var(--ink)] py-2.5 pl-4 pr-6 text-lg font-bold text-[var(--paper)]">
        <span className="relative flex size-3"><span className="absolute inset-0 animate-ping rounded-full bg-[var(--pop)] motion-reduce:animate-none" /><span className="relative size-3 rounded-full bg-[var(--pop)]" /></span>
        Happening now at Atharva University
      </p>
    );
  }
  const units: [string, number | null][] = [["days", c?.d ?? null], ["hours", c?.h ?? null], ["minutes", c?.m ?? null], ["seconds", c?.s ?? null]];
  return (
    <>
    {label && <p className="mb-2 text-sm opacity-80">Starts in</p>}
    <div role="timer" aria-label="Time until TECHITHON'27 starts" className="flex items-end gap-4 sm:gap-7">
      {units.map(([label, v], i) => (
        <div key={label} className="flex items-end gap-4 sm:gap-7">
          <div>
            <div className="overflow-hidden"><div key={v ?? "x"} className="tt-tick tt-display tt-tight text-[clamp(2.6rem,6.6vw,4.4rem)] leading-[0.85] tabular-nums">{v === null ? "--" : String(v).padStart(2, "0")}</div></div>
            <div className="mt-1 text-xs opacity-75">{label}</div>
          </div>
          {i < units.length - 1 && <span aria-hidden className="tt-display tt-tight pb-5 text-[clamp(1.6rem,4vw,2.6rem)] leading-none opacity-50">:</span>}
        </div>
      ))}
    </div>
    </>
  );
}

/**
 * The hero's one big moment: a browser window showing the fest homepage mid-build. Atharva's campus is the page
 * (tinted with the palette's --a so Remix recolours it), and the title is selected like a heading in a design tool,
 * with a "you" cursor landing on it. One load sequence, then it holds still.
 */
const TITLE_STYLES = [
  // Letters take their colour from --a-ink (see .tt-letter), so each style sets that rather than color.
  { name: "Solid", ink: "#fff", h1: "" },
  { name: "Outline", ink: "transparent", h1: "[-webkit-text-stroke:2px_#fff] sm:[-webkit-text-stroke:3px_#fff]" },
  { name: "Sun", ink: "var(--hl)", h1: "" },
  { name: "Slanted", ink: "#fff", h1: "-skew-x-[10deg]" },
];

function BuildFrame() {
  const [look, setLook] = useState(0);
  const cursor = useRef<HTMLSpanElement>(null);
  const back = useRef<ReturnType<typeof setTimeout>>(undefined);
  // The "you" cursor goes where the visitor is: it follows a mouse, or flies to a tap on touch screens
  // (no hover there), then glides home to the title.
  const moveTo = (e: React.PointerEvent) => {
    const el = cursor.current;
    if (!el?.offsetParent) return;
    const r = el.offsetParent.getBoundingClientRect();
    el.style.transitionDuration = e.pointerType === "mouse" ? "" : "450ms";
    el.style.translate = `${e.clientX - r.left - el.offsetLeft - 4}px ${e.clientY - r.top - el.offsetTop - 3}px`;
  };
  const home = () => { clearTimeout(back.current); if (cursor.current) cursor.current.style.translate = ""; };
  const follow = (e: React.PointerEvent) => { if (e.pointerType === "mouse") moveTo(e); };
  const tap = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") return;
    moveTo(e);
    clearTimeout(back.current);
    back.current = setTimeout(home, 2200);
  };
  useEffect(() => () => clearTimeout(back.current), []);
  return (
    <div style={{ "--d": ".15s" } as React.CSSProperties} className="tt-up relative mt-6 overflow-hidden rounded-[1.4rem] bg-[var(--d)] shadow-[0_50px_90px_-40px_rgba(0,0,0,.85)] ring-4 ring-[var(--ink)]">
      <div className="flex items-center gap-3 bg-[var(--paper)] px-4 py-3 text-[var(--ink)]">
        <span aria-hidden className="flex gap-1.5">{["pop", "sun", "a"].map((c) => <span key={c} className="size-3 rounded-full ring-1 ring-black/10" style={{ background: `var(--${c})` }} />)}</span>
        <a
          href="https://atharvauniversity.org"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Visit atharvauniversity.org (opens in a new tab)"
          className="group mx-auto flex min-w-0 items-center gap-2 rounded-full bg-[var(--ink)]/[.07] px-4 py-1.5 text-sm font-semibold transition hover:bg-[var(--ink)] hover:text-[var(--paper)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
        >
          <svg viewBox="0 0 24 24" className="size-3.5 shrink-0" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" /></svg>
          <span className="truncate"><span className="opacity-50">https://</span>atharvauniversity.org</span>
          <svg viewBox="0 0 24 24" className="size-3.5 shrink-0 opacity-60 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </a>
        <span className="hidden rounded-full bg-[var(--ink)] px-3 py-1 text-xs font-bold text-[var(--paper)] sm:block">Preview</span>
      </div>

      <div onPointerMove={follow} onPointerLeave={(e) => { if (e.pointerType === "mouse") home(); }} onPointerDown={tap} className="relative aspect-[4/5] [@media(pointer:fine)]:cursor-none sm:aspect-[16/8]">
        <Image src="/campuses/atharva.jpg" alt="Atharva University campus in Malad West, Mumbai" fill priority sizes="(min-width:1152px) 1152px, 100vw" className="tt-settle object-cover" />
        <span aria-hidden className="absolute inset-0 bg-[var(--a)] opacity-55 mix-blend-multiply" />
        <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <p className="absolute right-3 top-3 inline-flex items-center gap-2 rounded-full bg-[var(--paper)] px-3 py-1.5 text-xs font-bold text-[var(--ink)] sm:right-5 sm:top-5 sm:text-sm">
          <span aria-hidden className="size-2 rounded-full bg-[var(--pop)]" />Atharva University, Malad West
        </p>

        <div className="absolute inset-x-4 bottom-14 sm:inset-x-10 sm:bottom-14">
          <div className="relative w-fit">
            <span className="tt-select pointer-events-none absolute -inset-x-3 -inset-y-1 border-2 border-[var(--hl)] sm:-inset-x-4 sm:-inset-y-2">
              {["-left-[7px] -top-[7px]", "-right-[7px] -top-[7px]", "-bottom-[7px] -left-[7px]", "-bottom-[7px] -right-[7px]"].map((p) => (
                <span key={p} aria-hidden className={`absolute size-3 border-2 border-[var(--hl)] bg-[var(--paper)] ${p}`} />
              ))}
              <button
                type="button"
                onClick={() => setLook((l) => (l + 1) % TITLE_STYLES.length)}
                aria-label={`Restyle the title. Current style: ${TITLE_STYLES[look].name}`}
                className="pointer-events-auto absolute -top-9 left-[-2px] inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-[var(--hl)] px-2.5 py-1 text-sm font-bold text-[var(--ink)] transition active:scale-95 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white [@media(pointer:fine)]:cursor-none"
              >
                <svg viewBox="0 0 24 24" className="size-3.5" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                {look === 0 ? "Make this yours" : <>Style: {TITLE_STYLES[look].name}</>}
              </button>
            </span>
            <h1 style={{ "--a-ink": TITLE_STYLES[look].ink } as React.CSSProperties} className={`origin-bottom-left transition-transform duration-300 ${TITLE_STYLES[look].h1}`}>
              <ElasticTitle text="TECHITHON'27" className="block text-[clamp(2.5rem,12.6vw,9rem)] leading-[1]" />
            </h1>
            <span ref={cursor} aria-hidden className="tt-cursor pointer-events-none absolute -bottom-9 -right-10 z-10 flex items-start transition-[translate] duration-200 ease-out sm:-bottom-10 sm:-right-14">
              <svg viewBox="0 0 24 24" className="size-7 drop-shadow-[0_3px_4px_rgba(0,0,0,.4)]"><path d="M4 2.5 20 11l-7 1.8L9.2 20z" fill="var(--pop)" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" /></svg>
              <span className="-ml-1 mt-5 rounded-full bg-[var(--pop)] px-2.5 py-0.5 text-sm font-bold text-[var(--b-ink)]">you</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Glyph({ kind }: { kind: string }) {
  const c = "currentColor";
  return (
    <svg viewBox="0 0 100 100" className="size-14 sm:size-32" aria-hidden="true">
      {kind === "circle" && <circle cx="50" cy="50" r="42" fill={c} />}
      {kind === "square" && <rect x="10" y="10" width="80" height="80" rx="6" fill={c} />}
      {kind === "triangle" && <path d="M50 8 94 90H6Z" fill={c} />}
      {kind === "plus" && <path d="M38 6h24v32h32v24H62v32H38V62H6V38h32Z" fill={c} />}
      {kind === "arc" && <path d="M6 94A88 88 0 0 1 94 6v36A52 52 0 0 0 42 94Z" fill={c} />}
    </svg>
  );
}

/** The innovation journey as a stack of cards that pile up as you scroll. */
function JourneyStack() {
  return (
    <ol className="relative">
      {JOURNEY.map((b, i) => (
        <li key={b.title} className="sticky mb-[7vh] last:mb-0" style={{ top: `${92 + i * 16}px` }}>
          <article
            className="flex min-h-[54vh] flex-col justify-between gap-8 rounded-[2rem] p-7 shadow-[0_18px_40px_-18px_rgba(0,0,0,.45)] transition-colors duration-500 sm:p-12"
            style={{ background: `var(--${b.tone})`, color: `var(--${b.tone}-ink)` }}
          >
            <div className="flex flex-col-reverse items-start gap-5 sm:flex-row sm:justify-between sm:gap-6">
              <h3 className="tt-display tt-wide min-w-0 max-w-full break-words text-[clamp(1.5rem,7.4vw,2rem)] leading-[1.05] sm:max-w-[16ch] sm:text-[clamp(2rem,5vw,3.6rem)]">{b.title}</h3>
              <span className="shrink-0 opacity-90"><Glyph kind={b.glyph} /></span>
            </div>
            <div className="flex flex-wrap items-end justify-between gap-5">
              <p className="max-w-md text-[17px] leading-relaxed opacity-90">{b.text}</p>
              <p className="tt-display tt-tight text-5xl leading-none opacity-80">Step {i + 1}</p>
            </div>
          </article>
        </li>
      ))}
    </ol>
  );
}

/** A strip of event cards: swipe on a phone, drag or use the buttons on a computer. */
function EventsStrip({ onJoin }: { onJoin: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef({ down: false, x: 0, left: 0, moved: false });
  const nudge = (dir: number) => track.current?.scrollBy({ left: dir * 360, behavior: "smooth" });
  // Cards fly in once when the strip scrolls into view. "armed" is set by JS, so without JS the cards are simply visible.
  const [reveal, setReveal] = useState<"idle" | "armed" | "in">("idle");
  useEffect(() => {
    const el = track.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setReveal("in"); io.disconnect(); } }, { threshold: 0.25 });
    const arm = setTimeout(() => { setReveal((r) => (r === "idle" ? "armed" : r)); io.observe(el); }, 0);
    return () => { clearTimeout(arm); io.disconnect(); };
  }, []);
  return (
    <div className="relative left-1/2 w-screen -translate-x-1/2" data-reveal={reveal}>
      <div className="mx-auto mb-5 flex max-w-6xl justify-end gap-3 px-5">
        {[-1, 1].map((d) => (
          <button key={d} type="button" aria-label={d < 0 ? "Previous events" : "Next events"} onClick={() => nudge(d)} className="grid size-12 cursor-pointer place-items-center rounded-full border-2 border-current transition hover:bg-[var(--sun)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sun)]">
            <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true"><path d={d < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        ))}
      </div>
      <div
        ref={track}
        className="flex cursor-grab snap-x snap-proximity gap-5 overflow-x-auto pb-8 [padding-inline:max(1.25rem,calc((100vw-72rem)/2))] [scroll-padding-inline:max(1.25rem,calc((100vw-72rem)/2))] [scrollbar-width:none] active:cursor-grabbing [&::-webkit-scrollbar]:hidden"
        onPointerDown={(e) => { if (e.pointerType === "mouse" && track.current) drag.current = { down: true, x: e.clientX, left: track.current.scrollLeft, moved: false }; }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d.down || !track.current) return;
          const dx = e.clientX - d.x;
          if (Math.abs(dx) > 5) d.moved = true;
          track.current.scrollLeft = d.left - dx;
        }}
        onPointerUp={() => { drag.current.down = false; }}
        onPointerLeave={() => { drag.current.down = false; }}
        onClickCapture={(e) => { if (drag.current.moved) { e.stopPropagation(); e.preventDefault(); drag.current.moved = false; } }}
      >
        {EVENTS.map((e, i) => (
          <article
            key={e.title}
            className={`tt-card group relative flex min-h-[27rem] shrink-0 snap-start flex-col justify-between gap-8 overflow-hidden rounded-[2rem] p-7 transition duration-300 hover:-translate-y-2 hover:-rotate-1 ${e.hot ? "w-[86vw] sm:w-[34rem]" : "w-[82vw] sm:w-[25rem]"}`}
            style={{ background: `var(--${e.tone})`, color: `var(--${e.tone === "paper" ? "ink" : `${e.tone}-ink`})`, "--i": i } as React.CSSProperties}
          >
            <span aria-hidden className="pointer-events-none absolute -bottom-10 -right-10 opacity-[.16] transition duration-700 ease-out group-hover:-translate-x-3 group-hover:-translate-y-3 group-hover:rotate-[24deg] group-hover:scale-110 group-hover:opacity-30">
              <svg viewBox="0 0 100 100" className="size-56" fill="currentColor">
                {[
                  <circle key="c" cx="50" cy="50" r="42" />,
                  <rect key="s" x="10" y="10" width="80" height="80" rx="6" />,
                  <path key="t" d="M50 8 94 90H6Z" />,
                  <path key="p" d="M38 6h24v32h32v24H62v32H38V62H6V38h32Z" />,
                  <path key="a" d="M6 94A88 88 0 0 1 94 6v36A52 52 0 0 0 42 94Z" />,
                  <path key="st" d="M50 4l12 30 32 2-25 20 9 32-28-18-28 18 9-32L6 36l32-2z" />,
                ][i % 6]}
              </svg>
            </span>
            {e.hot && <span aria-hidden className="tt-sheen pointer-events-none absolute inset-y-0 -left-1/3 w-1/4 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/35 to-transparent" />}
            <div className="relative">
              <p className="inline-block rounded-full border-2 border-current px-3 py-1 text-sm font-semibold">{e.format}</p>
              <h3 className="tt-display tt-wide mt-5 text-[clamp(1.8rem,4vw,2.7rem)] leading-[1.02]">{e.title}</h3>
              <p className="mt-4 max-w-sm text-[17px] leading-relaxed opacity-90">{e.text}</p>
            </div>
            <button type="button" onClick={onJoin} className="relative w-fit cursor-pointer rounded-full bg-[var(--ink)] px-7 py-3 font-bold text-[var(--paper)] transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current">
              Join
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}

/** The day as a Mumbai local line: a train rides down the track as you scroll, stopping at each station. */
function Line() {
  const ref = useRef<HTMLOListElement>(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        setP(Math.min(1, Math.max(0, (innerHeight * 0.62 - r.top) / r.height)));
      });
    };
    on();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", on); removeEventListener("resize", on); };
  }, []);
  return (
    <ol ref={ref} className="relative ml-2 space-y-10 pl-16 sm:pl-20">
      <span aria-hidden className="absolute bottom-0 left-[1.1rem] top-0 w-2.5 rounded-full bg-[var(--ink)]/15" />
      <span aria-hidden className="absolute left-[1.1rem] top-0 w-2.5 rounded-full bg-[var(--pop)]" style={{ height: `${p * 100}%` }} />
      <span aria-hidden className="absolute left-[-0.25rem] z-10 grid h-8 w-[3.3rem] place-items-center rounded-lg bg-[var(--a)] text-sm font-bold text-[var(--a-ink)] shadow-md" style={{ top: `calc(${p * 100}% - 1rem)` }}>27</span>
      {PLAN.map((s, i) => (
        <li key={s.title} className="relative">
          <span aria-hidden className={`absolute -left-[3.55rem] top-2 size-6 rounded-full border-[5px] border-[var(--ink)] transition-colors sm:-left-[4.3rem] ${p * (PLAN.length - 1) >= i - 0.15 ? "bg-[var(--pop)]" : "bg-[var(--paper)]"}`} />
          <p className="text-sm font-bold" style={{ color: "color-mix(in srgb, var(--pop) 70%, var(--ink))" }}>{s.time}</p>
          <h3 className="tt-display tt-wide text-[clamp(1.7rem,4vw,2.8rem)] leading-[1.05]">{s.title}</h3>
          <p className="mt-1 max-w-lg text-[17px] leading-relaxed opacity-80">{s.text}</p>
        </li>
      ))}
    </ol>
  );
}

const BARS = [3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 3, 1, 2, 4, 1, 2, 1, 1, 3, 2, 1, 4, 2, 1, 3, 1, 2];

/* ──────────────── The site ──────────────── */

type Props = {
  event: { id: string; title: string; date: string; location: string; capacity: number; eventType: string; teamMinSize: number; teamMaxSize: number; additionalQuestions: unknown } | null;
  registered: boolean;
  ticketId: string | null;
};

export function TechithonSite({ event, registered, ticketId }: Props) {
  const router = useRouter();
  const [pal, setPal] = useState(0);

  const register = () => {
    if (!event) { toast.error("Registration isn't open yet."); return; }
    if (registered && ticketId) { router.push(`/dashboard/tickets/${ticketId}`); return; }
    // registration happens on its own page, which handles sign-in and saves to the database
    router.push(`${PATH}/register`);
  };

  const solid = "cursor-pointer rounded-full font-bold transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2";
  const section = "transition-colors duration-500";

  return (
    <div className={`tt relative min-h-screen overflow-x-clip bg-[var(--paper)] text-[var(--ink)]`} style={PALETTES[pal].v as React.CSSProperties}>
      <style>{`
        @keyframes tt-up{from{opacity:0;transform:translateY(28px)}}
        .tt-up{animation:tt-up .9s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:var(--d,0s)}
        .tt-letter{color:var(--a-ink);transition:translate .35s cubic-bezier(.2,.9,.3,1.4),color .2s}
        .tt-letter:hover{translate:0 -12%;color:var(--hl)}
        @keyframes tt-rise{from{transform:translateY(70%) rotate(8deg);opacity:0}}
        .tt-rise{animation:tt-rise .8s cubic-bezier(.2,.8,.2,1) backwards,tt-wave 7s ease-in-out infinite;animation-delay:calc(var(--i) * 45ms + .15s),calc(var(--i) * 55ms + 2.4s)}
        @keyframes tt-wave{0%,14%,100%{transform:none}6%{transform:translateY(-12%) rotate(-3deg)}}
        @keyframes tt-pop{from{scale:0}}
        .tt-pop{animation-name:var(--float),tt-pop;animation-duration:var(--float-dur),1s;animation-timing-function:ease-in-out,cubic-bezier(.34,1.56,.64,1);animation-iteration-count:infinite,1;animation-fill-mode:none,backwards;animation-delay:0s,var(--d,0s)}
        /* parallax */.tt-par{translate:calc(var(--mx,0) * var(--depth) * -1px) calc(var(--my,0) * var(--depth) * -1px);transition:translate .8s cubic-bezier(.2,.8,.2,1)}
        @keyframes tt-pulse{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--hl) 70%,transparent)}70%,100%{box-shadow:0 0 0 22px transparent}}
        .tt-pulse{animation:tt-pulse 2.2s ease-out 1.6s infinite}
        @keyframes tt-tick{from{transform:translateY(-40%);opacity:0}}
        .tt-tick{animation:tt-tick .45s cubic-bezier(.2,.8,.2,1)}
        @keyframes tt-fa{0%,100%{transform:translate(0,0) rotate(0)}50%{transform:translate(-16px,24px) rotate(8deg)}}
        @keyframes tt-fb{0%,100%{transform:translate(0,0) rotate(-6deg)}50%{transform:translate(20px,-18px) rotate(7deg)}}
        @keyframes tt-spin{to{transform:rotate(360deg)}}
        @keyframes tt-marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}
        .tt-fa{animation:tt-fa 9s ease-in-out infinite}
        .tt-fb{animation:tt-fb 11s ease-in-out infinite}
        .tt-spin{animation:tt-spin 40s linear infinite}
        .tt-marquee{animation:tt-marquee 36s linear infinite}
        @keyframes tt-sheen{0%{transform:translateX(0)}60%,100%{transform:translateX(520%)}}
        .tt-sheen{animation:tt-sheen 2.8s ease-in-out infinite}
        @keyframes tt-settle{from{transform:scale(1.14)}}
        .tt-settle{animation:tt-settle 2.6s cubic-bezier(.2,.8,.2,1) .15s backwards}
        @keyframes tt-select{from{clip-path:inset(0 100% 100% 0);opacity:0}to{clip-path:inset(-60px -20px -20px -20px);opacity:1}}
        .tt-select{animation:tt-select .7s cubic-bezier(.2,.8,.2,1) 1.25s backwards}
        @keyframes tt-cursor{from{transform:translate(38vw,22vh);opacity:0}25%{opacity:1}}
        .tt-cursor{animation:tt-cursor 1.3s cubic-bezier(.3,.7,.2,1) 1.6s backwards}
        [data-reveal=armed] .tt-card{opacity:0}
        @keyframes tt-card-in{from{opacity:0;transform:translateX(35vw) rotate(7deg)}}
        [data-reveal=in] .tt-card{animation:tt-card-in 1s cubic-bezier(.2,.8,.2,1) calc(var(--i) * 110ms) backwards}
        @media (prefers-reduced-motion:reduce){.tt-par{translate:none}.tt-pop,.tt-pulse,.tt-tick,.tt-up,.tt-rise,.tt-letter,.tt-fa,.tt-fb,.tt-spin,.tt-marquee,.tt-sheen,.tt-settle,.tt-select,.tt-cursor{animation:none}}
        details > summary{list-style:none}
        details > summary::-webkit-details-marker{display:none}
      `}</style>

      <ClickBurst />

      {/* Nav */}
      <header className="fixed inset-x-0 top-3 z-50 px-3">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full bg-[var(--paper)]/92 py-2 pl-6 pr-2 text-[var(--ink)] shadow-[0_8px_30px_-12px_rgba(0,0,0,.5)] backdrop-blur" aria-label="TECHITHON'27">
          <a href="#top" className="tt-display tt-tight text-2xl leading-none sm:text-3xl">TECHITHON&apos;27</a>
          <div className="hidden items-center gap-7 text-sm font-semibold md:flex">
            <a href="#journey" className="hover:underline hover:decoration-2 hover:underline-offset-8">The journey</a>
            <a href="#events" className="hover:underline hover:decoration-2 hover:underline-offset-8">Events</a>
            <a href="#games" className="hover:underline hover:decoration-2 hover:underline-offset-8">Games</a>
            <a href="#faq" className="hover:underline hover:decoration-2 hover:underline-offset-8">Questions</a>
          </div>
          <button type="button" onClick={register} className={`${solid} bg-[var(--ink)] px-6 py-2.5 text-sm text-[var(--paper)] focus-visible:outline-[var(--ink)]`}>
            {registered ? "My ticket" : "Register"}
          </button>
        </nav>
      </header>

      {/* Hero: the fest's homepage, mid-build. Atharva's campus is the page; the title is selected like in a design tool. */}
      <section id="top" className={`relative overflow-hidden bg-[var(--a)] px-5 pb-24 pt-28 text-[var(--a-ink)] sm:pt-32 ${section}`}>
        <span aria-hidden className="pointer-events-none absolute inset-0 opacity-[.14] mix-blend-multiply" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

        <div className="absolute inset-x-4 bottom-4 z-40 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setPal((i) => (i + 1) % PALETTES.length)}
            className="cursor-pointer rounded-full border-2 border-[#111] bg-[#F4F3EE] px-5 py-2.5 text-sm font-bold text-[#111] shadow-[3px_3px_0_#111] transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111]"
          >
            Remix the colours <span className="font-medium opacity-60">({PALETTES[pal].name})</span>
          </button>
        </div>

        <div className="relative z-10 mx-auto max-w-6xl">
          <p style={{ "--d": "0s" } as React.CSSProperties} className="tt-up inline-flex w-fit items-center gap-3 rounded-full bg-[var(--paper)] py-1.5 pl-1.5 pr-5 text-sm font-bold text-[var(--ink)] sm:text-base">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white ring-2 ring-[var(--ink)]/10">
              <span className="relative size-8"><Image src="/campuses/atharva-crest.png" alt="" fill sizes="32px" className="object-contain" /></span>
            </span>
            Atharva University&apos;s 50th Project Friday presents
          </p>

          <BuildFrame />

          <div style={{ "--d": ".9s" } as React.CSSProperties} className="tt-up mt-10 grid gap-7 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
            <div>
              <p className="max-w-2xl text-[clamp(1.25rem,2.5vw,1.8rem)] font-bold leading-[1.15]">Build the website for the fest. Show off your creativity and coding skills.</p>
              <p className="mt-2 max-w-2xl text-lg opacity-90">Friday 4 December at Atharva University, Mumbai. Free for all students.</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
              <button type="button" onClick={register} className={`${solid} tt-pulse bg-[var(--hl)] px-10 py-4 text-lg text-[var(--a)] focus-visible:outline-[var(--a-ink)]`}>
                {registered ? "View my ticket" : "Register free"}
              </button>
              <a href="#games" className="text-lg font-bold underline decoration-[var(--hl)] decoration-4 underline-offset-8">Play a game first</a>
            </div>
          </div>
          <div style={{ "--d": "1.05s" } as React.CSSProperties} className="tt-up mt-9"><Countdown label /></div>
        </div>
      </section>

      {/* Marquee: tilts with your scroll speed */}
      <ScrollSkew>
      <div className="overflow-hidden whitespace-nowrap bg-[var(--ink)] py-4 text-[var(--paper)]" aria-hidden>
        <div className="tt-marquee inline-block">
          {[0, 1].map((k) => (
            <span key={k} className="tt-display tt-wide inline-flex items-center text-[clamp(1.4rem,3vw,2.2rem)]">
              {MARQUEE.map((m, i) => (
                <span key={`${k}-${i}`} className="inline-flex items-center">
                  <span style={i % 2 ? { WebkitTextStroke: "1.5px var(--paper)", color: "transparent" } : undefined}>{m}</span>
                  <span className="mx-7 inline-block size-3 rotate-45 bg-[var(--pop)]" />
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>
      </ScrollSkew>

      {/* Cinematic chapter: the words zoom past as you scroll */}
      <Cinema words={["Build it.", "Ship it.", "Show it."]} />

      {/* Physics pit */}
      <section aria-labelledby="pit-title" className="px-5 pt-20 sm:pt-28">
        <div className="mx-auto max-w-6xl">
          <h2 id="pit-title" className="tt-display tt-wide max-w-4xl text-[clamp(2rem,5.4vw,4.2rem)] leading-[1]">Throw it around</h2>
          <p className="mt-4 max-w-xl text-xl leading-relaxed opacity-80">Grab a ball and fling it. Tap one to kick it up.</p>
        </div>
        <div className={`mx-auto mt-8 max-w-6xl overflow-hidden rounded-[2rem] border-4 border-[var(--ink)] bg-[var(--d)] ${section}`}>
          <Playground />
        </div>
      </section>

      {/* The innovation journey */}
      <section id="journey" className="scroll-mt-4 px-5 py-24 sm:py-32">
        <div className="mx-auto max-w-5xl">
          <h2 className="tt-display tt-wide max-w-4xl text-[clamp(2rem,5.4vw,4.2rem)] leading-[1]">From idea to recognition</h2>
          <p className="mt-5 max-w-2xl text-xl leading-relaxed opacity-80">
            TECHITHON follows every project through five stages, from the first idea to the moment it is recognised on stage.
          </p>
          <div className="mt-14"><JourneyStack /></div>
        </div>
      </section>

      {/* Events */}
      <section id="events" className={`scroll-mt-4 bg-[var(--d)] px-5 py-24 text-[var(--d-ink)] sm:py-32 ${section}`}>
        <div className="mx-auto max-w-6xl">
          <h2 className="tt-display tt-wide max-w-4xl text-[clamp(2rem,5.4vw,4.2rem)] leading-[1]">Events and competitions</h2>
          <p className="mb-8 mt-5 max-w-2xl text-xl leading-relaxed opacity-80">TECHITHON calls itself India&apos;s biggest IEEE project exhibition and technology festival. Swipe or drag to see what happens there.</p>
          <EventsStrip onJoin={register} />
        </div>
      </section>


      {/* Games */}
      <section id="games" className={`scroll-mt-4 bg-[var(--a)] px-5 py-24 text-[var(--a-ink)] sm:py-32 ${section}`}>
        <div className="mx-auto max-w-6xl">
          <h2 className="tt-display tt-wide max-w-4xl text-[clamp(2rem,5.4vw,4.2rem)] leading-[1]">Welcome to TECHITHON OS</h2>
          <p className="mb-12 mt-5 max-w-xl text-xl leading-relaxed opacity-90">Drag the windows around. Beat the runner to unlock your ticket, or just register.</p>
          <Desktop
            onRegister={register}
            registered={registered}
            countdown={<Countdown />}
            about={<p className="text-lg leading-relaxed">Atharva University, Malad (W), Mumbai, hosts TECHITHON. The last edition brought together 108+ projects, 2000+ participants and 150+ mentors over three days.</p>}
          />
          <h3 className="tt-display tt-wide mb-8 mt-24 text-[clamp(1.6rem,3.6vw,2.8rem)] leading-[1]">Two more quick games</h3>
          <Games />
        </div>
      </section>

      {/* The day */}
      <section className="px-5 py-24 sm:py-32">
        <div className="mx-auto max-w-4xl">
          <h2 className="tt-display tt-wide text-[clamp(2rem,5.4vw,4.2rem)] leading-[1]">The day, Friday 4 December</h2>
          <p className="mb-14 mt-5 max-w-xl text-xl leading-relaxed opacity-80">Like the Mumbai local, it runs on a line. Scroll and the train moves.</p>
          <Line />
        </div>
      </section>

      {/* Last edition in numbers */}
      <section className={`bg-[var(--ink)] px-5 py-24 text-[var(--paper)] sm:py-32 ${section}`}>
        <div className="mx-auto max-w-6xl">
          <h2 className="tt-display tt-wide max-w-4xl text-[clamp(2rem,5.4vw,4.2rem)] leading-[1]">The last one was huge</h2>
          <p className="mt-5 max-w-2xl text-xl leading-relaxed opacity-80">IEEE TECHITHON 2026 ran for three days at Atharva University, 28 to 30 January.</p>
          <dl className="mt-14 grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4">
            {LAST_EDITION.map((x, i) => (
              <div key={x.label} className="flex flex-col-reverse border-t-4 pt-5" style={{ borderColor: `var(--${["pop", "sun", "a", "paper"][i]})` }}>
                <dt className="mt-3 text-lg opacity-80">{x.label}</dt>
                <dd className="tt-display tt-tight text-[clamp(3.4rem,10vw,7rem)] leading-[0.85] tabular-nums">{x.n}</dd>
              </div>
            ))}
          </dl>
          <ul className="mt-16 flex flex-wrap gap-3" aria-label="Technology areas">
            {DOMAINS.map((d) => <li key={d} className="rounded-full border-2 border-[var(--paper)]/40 px-4 py-2 font-semibold">{d}</li>)}
          </ul>
          <p className="mt-8 text-sm opacity-60">Figures from <a href="https://atharvauniversity.org/ieee-techithon-2026" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">atharvauniversity.org</a>.</p>
        </div>
      </section>

      {/* Atharva University */}
      <section className={`bg-[var(--c)] px-5 py-24 text-[var(--c-ink)] sm:py-32 ${section}`}>
        <div className="mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-[auto_1fr] md:gap-20">
          <div className="relative mx-auto">
            <span aria-hidden className="tt-spin absolute -inset-6 rounded-full border-[6px] border-dashed border-[var(--ink)]/50" />
            <div className="w-48 overflow-hidden rounded-full bg-white p-4 shadow-[10px_10px_0_var(--ink)] sm:w-64">
              <div className="relative aspect-square w-full"><Image src="/campuses/atharva-university-emblem.png" alt="Atharva University emblem" fill sizes="256px" className="object-contain" /></div>
            </div>
          </div>
          <div>
            <h2 className="tt-display tt-wide text-[clamp(2.2rem,6vw,4.6rem)] leading-[1]">Hosted by Atharva University, Mumbai</h2>
            <p className="mt-5 max-w-xl text-2xl font-bold leading-snug">27 years of legacy, now transforming into a university.</p>
            <p className="mt-4 max-w-xl text-lg leading-relaxed opacity-90">TECHITHON&apos;27 is part of the 50th Project Friday, where students innovate, create and present. Come and build with us in Malad West.</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
              <a href="https://atharvauniversity.org" target="_blank" rel="noopener noreferrer" className={`${solid} bg-[var(--ink)] px-8 py-4 text-[var(--paper)] focus-visible:outline-[var(--ink)]`}>Visit atharvauniversity.org</a>
              <Link href="/colleges/atharva-university" className="text-lg font-bold underline decoration-4 underline-offset-8">See the campus page</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Register: a ticket that tilts and shines */}
      <section id="register" className={`scroll-mt-4 bg-[var(--d)] px-5 py-24 text-[var(--d-ink)] sm:py-32 ${section}`}>
        <div className="mx-auto max-w-4xl">
          <h2 className="tt-display tt-wide mb-12 text-center text-[clamp(2rem,5.4vw,4.2rem)] leading-[1]">{registered ? "You are in" : "Your ticket is waiting"}</h2>
          <TiltCard className="overflow-hidden rounded-[1.75rem] bg-[var(--paper)] text-[var(--ink)] shadow-[0_40px_80px_-30px_rgba(0,0,0,.8)] md:flex">
            <div className="flex-1 p-8 sm:p-12">
              <p className="text-sm font-bold" style={{ color: "color-mix(in srgb, var(--pop) 65%, var(--ink))" }}>{registered ? "You are registered" : "Admit one student"}</p>
              <p className="tt-display tt-tight mt-2 text-[clamp(3rem,9vw,5.6rem)] leading-[0.9]">TECHITHON&apos;27</p>
              <p className="mt-2 text-xl font-bold">Website Building Competition</p>
              <dl className="mt-7 grid gap-x-8 gap-y-4 text-[15px] sm:grid-cols-2">
                <div><dt className="opacity-60">When</dt><dd className="text-lg font-bold">Friday 4 December, 10:00 AM</dd></div>
                <div><dt className="opacity-60">Where</dt><dd className="text-lg font-bold">Atharva University, Mumbai</dd></div>
                <div><dt className="opacity-60">Entry</dt><dd className="text-lg font-bold">Free, no limit on seats</dd></div>
                <div><dt className="opacity-60">Who</dt><dd className="text-lg font-bold">All students</dd></div>
              </dl>
            </div>
            <div className="relative flex flex-col justify-center gap-5 border-t-2 border-dashed border-[var(--ink)]/40 p-8 sm:p-12 md:w-80 md:border-l-2 md:border-t-0">
              <span aria-hidden className="absolute -top-3 left-0 hidden size-6 -translate-x-1/2 rounded-full bg-[var(--d)] md:block" />
              <span aria-hidden className="absolute -bottom-3 left-0 hidden size-6 -translate-x-1/2 rounded-full bg-[var(--d)] md:block" />
              <span aria-hidden className="absolute -left-3 top-0 size-6 -translate-y-1/2 rounded-full bg-[var(--d)] md:hidden" />
              <span aria-hidden className="absolute -right-3 top-0 size-6 -translate-y-1/2 rounded-full bg-[var(--d)] md:hidden" />
              <div aria-hidden className="flex h-16 items-stretch gap-[3px]">
                {BARS.map((w, i) => <span key={i} className="bg-[var(--ink)]" style={{ width: w * 2.2 }} />)}
              </div>
              <ol className="space-y-1 text-[15px] opacity-80">
                <li>1. Sign in with Google</li>
                <li>2. Confirm your details</li>
                <li>3. Get your QR ticket</li>
              </ol>
              <button type="button" onClick={register} className={`${solid} bg-[var(--pop)] py-4 text-lg text-[var(--b-ink)] focus-visible:outline-[var(--ink)]`}>
                {registered ? "View my ticket" : "Register free"}
              </button>
              {!event && <p className="text-sm opacity-70">Registration opens soon.</p>}
            </div>
          </TiltCard>
          <p className="mt-8 text-center text-sm opacity-75">Move your pointer over the ticket. The same event is listed on <Link href="/events/techithon-27" className="font-bold underline underline-offset-4">CollegeEvent</Link>.</p>
        </div>
      </section>

      {/* Questions */}
      <section id="faq" className="scroll-mt-4 px-5 py-24 sm:py-32">
        <div className="mx-auto max-w-3xl">
          <h2 className="tt-display tt-wide text-[clamp(2rem,5.4vw,4.2rem)] leading-[1]">Questions</h2>
          <div className="mt-12 border-t-4 border-[var(--ink)]">
            {FAQ.map((f, i) => (
              <details key={f.q} open={i === 0} className="group border-b-2 border-[var(--ink)]/20">
                <summary className="flex cursor-pointer items-center justify-between gap-4 py-6 text-xl font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]">
                  {f.q}
                  <span aria-hidden className="tt-display grid size-10 shrink-0 place-items-center rounded-full bg-[var(--pop)] text-2xl text-[var(--b-ink)] transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="max-w-xl pb-6 text-lg leading-relaxed opacity-80">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Footer: the collaboration lockup. Host first: Atharva's college page, then our homepage. */}
      <footer className="relative overflow-hidden bg-[var(--ink)] px-5 pb-12 pt-16 text-center text-[var(--paper)]">
        <p className="text-sm font-bold opacity-70">Brought to you by</p>
        <div className="mt-5 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-6">
          <Link href="/colleges/atharva-university" className="group inline-flex items-center gap-3 rounded-full bg-[var(--paper)] py-2 pl-2 pr-6 text-[var(--ink)] shadow-[4px_4px_0_var(--pop)] transition hover:-translate-y-1 hover:shadow-[6px_6px_0_var(--pop)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--paper)]">
            <span className="grid size-12 place-items-center rounded-full bg-white"><Image src="/campuses/atharva-crest.png" alt="" width={40} height={34} className="h-9 w-auto" /></span>
            <span className="tt-display tt-wide text-xl">Atharva University</span>
          </Link>
          <span aria-hidden className="tt-display text-5xl leading-none text-[var(--hl)] transition-transform duration-500 hover:rotate-90">&times;</span>
          <Link href="/" className="group inline-flex items-center gap-3 rounded-full bg-[var(--paper)] py-2 pl-2 pr-6 text-[var(--ink)] shadow-[4px_4px_0_var(--pop)] transition hover:-translate-y-1 hover:shadow-[6px_6px_0_var(--pop)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--paper)]">
            <span className="grid size-12 place-items-center rounded-full bg-white"><Image src="/logo-mark.png" alt="" width={36} height={36} className="size-9" /></span>
            <span className="tt-display tt-wide text-xl">CollegeEvent</span>
          </Link>
        </div>
        <p className="tt-display tt-tight mt-12 text-[clamp(3rem,13vw,9rem)] leading-[.85] opacity-90">TECHITHON&apos;27</p>
        <p className="mx-auto mt-4 max-w-xl opacity-75">Website Building Competition at Atharva University, Malad West, Mumbai. Friday 4 December.</p>
        <p className="mt-8 text-xs opacity-50">&copy; {new Date().getFullYear()} Atharva University &times; CollegeEvent</p>
      </footer>

    </div>
  );
}

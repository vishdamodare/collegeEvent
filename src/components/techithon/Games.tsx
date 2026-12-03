"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

/** Best score kept in this browser only (no account needed). */
function useBest(key: string, lowerIsBetter = false) {
  const [best, setBest] = useState<number | null>(null);
  const ref = useRef<number | null>(null);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const v = localStorage.getItem(key);
        if (v !== null) { ref.current = Number(v); setBest(Number(v)); }
      } catch {}
    }, 0);
    return () => clearTimeout(t);
  }, [key]);
  const record = useCallback((v: number) => {
    const prev = ref.current;
    if (prev === null || (lowerIsBetter ? v < prev : v > prev)) {
      ref.current = v;
      setBest(v);
      try { localStorage.setItem(key, String(v)); } catch {}
      return true;
    }
    return false;
  }, [key, lowerIsBetter]);
  return [best, record] as const;
}

const PLAY_S = 20;

type Bug = { id: number; x: number; y: number; gold: boolean };

function BugIcon({ gold }: { gold: boolean }) {
  const c = gold ? "#E8B63D" : "#C23B4A";
  return (
    <svg viewBox="0 0 48 48" className="size-11" aria-hidden="true">
      <g stroke={c} strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M14 18l-8-5M14 25H4M14 32l-8 6M34 18l8-5M34 25h10M34 32l8 6M20 10l-3-6M28 10l3-6" />
      </g>
      <ellipse cx="24" cy="28" rx="11" ry="14" fill={c} />
      <path d="M24 16v26" stroke="#3A0B15" strokeWidth="2.5" opacity=".55" />
      <circle cx="24" cy="14" r="6" fill={c} />
    </svg>
  );
}

/** Bug Hunt: squash the bugs as they pop up. 20 seconds. Gold bugs are worth 3. */
function BugHunt() {
  const [phase, setPhase] = useState<"idle" | "play" | "over">("idle");
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(PLAY_S);
  const [bugs, setBugs] = useState<Bug[]>([]);
  const [newBest, setNewBest] = useState(false);
  const [best, record] = useBest("tt27-bughunt-best");
  const timers = useRef<number[]>([]);
  const scoreRef = useRef(0);
  const nextId = useRef(1);

  const clearTimers = () => { timers.current.forEach((t) => { clearTimeout(t); clearInterval(t); }); timers.current = []; };
  useEffect(() => clearTimers, []);

  const finish = useCallback(() => {
    clearTimers();
    setBugs([]);
    setPhase("over");
    setNewBest(scoreRef.current > 0 && record(scoreRef.current));
  }, [record]);

  const start = () => {
    clearTimers();
    scoreRef.current = 0;
    setScore(0); setLeft(PLAY_S); setBugs([]); setNewBest(false); setPhase("play");
    timers.current.push(
      window.setInterval(() => {
        setLeft((l) => {
          if (l <= 1) { setTimeout(finish, 0); return 0; }
          return l - 1;
        });
      }, 1000),
      window.setInterval(() => {
        const id = nextId.current++;
        const bug: Bug = { id, x: 7 + Math.random() * 84, y: 10 + Math.random() * 76, gold: Math.random() < 0.14 };
        setBugs((b) => [...b.slice(-5), bug]);
        timers.current.push(window.setTimeout(() => setBugs((b) => b.filter((x) => x.id !== id)), 1250));
      }, 620),
    );
  };

  const squash = (bug: Bug) => {
    scoreRef.current += bug.gold ? 3 : 1;
    setScore(scoreRef.current);
    setBugs((b) => b.filter((x) => x.id !== bug.id));
  };

  return (
    <div>
      <p className="mb-3 flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm text-[#F2F3F7]/75">
        <span>Score <b className="tt-display text-3xl tabular-nums text-[#E8B63D]">{score}</b></span>
        <span>Time left <b className={`tt-display text-3xl tabular-nums ${left <= 5 && phase === "play" ? "text-[#E0606D]" : "text-[#F2F3F7]"}`}>{left}</b></span>
        <span>Best <b className="tt-display text-3xl tabular-nums text-[#F2F3F7]">{best ?? "none"}</b></span>
      </p>
      <div
        className="relative h-[320px] select-none overflow-hidden rounded-md border border-[#F2F3F7]/20 bg-[#0E1B3A] touch-manipulation sm:h-[380px]"
        style={{ backgroundImage: "linear-gradient(rgba(242,243,247,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(242,243,247,.06) 1px,transparent 1px)", backgroundSize: "40px 40px" }}
      >
        <AnimatePresence>
          {bugs.map((b) => (
            <motion.button
              key={b.id}
              type="button"
              aria-label={b.gold ? "Gold bug, 3 points" : "Bug, 1 point"}
              onPointerDown={() => squash(b)}
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 22 }}
              className="absolute grid size-16 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-[#E8B63D]"
              style={{ left: `${b.x}%`, top: `${b.y}%` }}
            >
              <BugIcon gold={b.gold} />
            </motion.button>
          ))}
        </AnimatePresence>
        {phase !== "play" && (
          <div className="absolute inset-0 grid place-items-center bg-[#0E1B3A]/92 p-6 text-center">
            <div>
              <p className="tt-display text-5xl font-extrabold text-[#F2F3F7]">{phase === "over" ? `${score} bugs squashed` : "Squash the bugs"}</p>
              <p className="mx-auto mt-2 max-w-xs text-sm text-[#F2F3F7]/75">
                {phase === "over" ? (newBest ? "New best. Beat it again?" : "Good run. Try for a higher score.") : "Tap each bug before it disappears. Gold bugs count for 3."}
              </p>
              <button type="button" onClick={start} className="mt-5 cursor-pointer rounded-md bg-[#E8B63D] px-8 py-3 font-bold text-[#3A0B15] transition hover:bg-[#F6D987] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2F3F7]">
                {phase === "over" ? "Play again" : "Start"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const SYMBOLS = ["</>", "{ }", "#", "( )", "=>", "&&", "404", "www"];
type Card = { id: number; sym: string; matched: boolean };

/** Memory Match: find the 8 pairs in as few moves as you can. */
function MemoryMatch() {
  const [cards, setCards] = useState<Card[]>([]);
  const [open, setOpen] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);
  const [newBest, setNewBest] = useState(false);
  const [best, record] = useBest("tt27-memory-best", true);
  const busy = useRef(false);
  const timer = useRef<number>(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const start = () => {
    clearTimeout(timer.current);
    const deck = [...SYMBOLS, ...SYMBOLS].map((sym, i) => ({ id: i, sym, matched: false }));
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    busy.current = false;
    setCards(deck); setOpen([]); setMoves(0); setWon(false); setNewBest(false);
  };

  const flip = (idx: number) => {
    if (busy.current || open.includes(idx) || cards[idx].matched) return;
    const next = [...open, idx];
    setOpen(next);
    if (next.length < 2) return;
    const m = moves + 1;
    setMoves(m);
    const [a, b] = next;
    if (cards[a].sym === cards[b].sym) {
      const updated = cards.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c));
      setCards(updated);
      setOpen([]);
      if (updated.every((c) => c.matched)) { setWon(true); setNewBest(record(m)); }
    } else {
      busy.current = true;
      timer.current = window.setTimeout(() => { setOpen([]); busy.current = false; }, 750);
    }
  };

  return (
    <div>
      <p className="mb-3 flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm text-[#F2F3F7]/75">
        <span>Moves <b className="tt-display text-3xl tabular-nums text-[#E8B63D]">{moves}</b></span>
        <span>Pairs found <b className="tt-display text-3xl tabular-nums text-[#F2F3F7]">{cards.filter((c) => c.matched).length / 2} of 8</b></span>
        <span>Fewest moves <b className="tt-display text-3xl tabular-nums text-[#F2F3F7]">{best ?? "none"}</b></span>
      </p>
      <div className="relative">
        <div className="grid grid-cols-4 gap-2 sm:gap-3" style={{ perspective: 900 }}>
          {(cards.length ? cards : Array.from({ length: 16 }, (_, i) => ({ id: i, sym: "", matched: false }))).map((c, i) => {
            const shown = open.includes(i) || c.matched;
            return (
              <button
                key={c.id}
                type="button"
                disabled={!cards.length}
                onClick={() => flip(i)}
                aria-label={shown ? c.sym : "Hidden card"}
                className="aspect-square cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-[#E8B63D]"
              >
                <motion.span className="relative block size-full" style={{ transformStyle: "preserve-3d" }} animate={{ rotateY: shown ? 180 : 0 }} transition={{ duration: 0.35 }}>
                  <span className="tt-display absolute inset-0 grid place-items-center rounded-md border border-[#E8B63D]/50 bg-[#7C282F] text-2xl font-bold text-[#E8B63D] [backface-visibility:hidden]">&apos;27</span>
                  <span
                    className={`tt-display absolute inset-0 grid place-items-center rounded-md border text-3xl font-extrabold [backface-visibility:hidden] sm:text-4xl ${c.matched ? "border-[#E8B63D] bg-[#E8B63D] text-[#3A0B15]" : "border-[#F2F3F7]/40 bg-[#F2F3F7] text-[#14264F]"}`}
                    style={{ transform: "rotateY(180deg)" }}
                  >
                    {c.sym}
                  </span>
                </motion.span>
              </button>
            );
          })}
        </div>
        {(!cards.length || won) && (
          <div className="absolute inset-0 grid place-items-center rounded-md bg-[#0E1B3A]/92 p-6 text-center">
            <div>
              <p className="tt-display text-5xl font-extrabold text-[#F2F3F7]">{won ? `Cleared in ${moves} moves` : "Match the pairs"}</p>
              <p className="mx-auto mt-2 max-w-xs text-sm text-[#F2F3F7]/75">{won ? (newBest ? "Fewest moves so far. Try to beat it?" : "Nice. Can you do it in fewer?") : "Flip two cards at a time and find all 8 code pairs."}</p>
              <button type="button" onClick={start} className="mt-5 cursor-pointer rounded-md bg-[#E8B63D] px-8 py-3 font-bold text-[#3A0B15] transition hover:bg-[#F6D987] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2F3F7]">
                {won ? "Play again" : "Start"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const TABS = [
  { id: "bug", label: "bug-hunt.html" },
  { id: "memory", label: "memory-match.html" },
] as const;

/** The games sit in a browser-window frame: the tabs are real tabs. */
export function Games() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("bug");
  return (
    <div className="mx-auto max-w-2xl overflow-hidden rounded-lg border border-[#F2F3F7]/25 bg-[#14264F] shadow-[10px_10px_0_#E8B63D]">
      <div role="tablist" aria-label="Games" className="flex gap-1 border-b border-[#F2F3F7]/25 bg-[#0E1B3A] px-2 pt-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`cursor-pointer rounded-t-md px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-[#E8B63D] ${tab === t.id ? "bg-[#14264F] text-[#F2F3F7]" : "text-[#F2F3F7]/55 hover:text-[#F2F3F7]"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="p-4 sm:p-6">{tab === "bug" ? <BugHunt /> : <MemoryMatch />}</div>
    </div>
  );
}

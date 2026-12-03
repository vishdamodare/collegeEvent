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

const PLAY_MS = 20;

type Bug = { id: number; x: number; y: number; gold: boolean };

/** Bug Hunt: squash the bugs as they pop up. 20 seconds. Gold bugs are worth 3. */
function BugHunt() {
  const [phase, setPhase] = useState<"idle" | "play" | "over">("idle");
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(PLAY_MS);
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
    setScore(0); setLeft(PLAY_MS); setBugs([]); setNewBest(false); setPhase("play");
    timers.current.push(
      window.setInterval(() => {
        setLeft((l) => {
          if (l <= 1) { setTimeout(finish, 0); return 0; }
          return l - 1;
        });
      }, 1000),
      window.setInterval(() => {
        const id = nextId.current++;
        const bug: Bug = { id, x: 6 + Math.random() * 84, y: 8 + Math.random() * 78, gold: Math.random() < 0.14 };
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
      <div className="mb-3 flex items-center justify-between text-sm font-semibold">
        <span className="rounded-full bg-white/10 px-3 py-1">Score <b className="text-[#22D3EE] tabular-nums">{score}</b></span>
        <span className="rounded-full bg-white/10 px-3 py-1">Time <b className={`tabular-nums ${left <= 5 && phase === "play" ? "text-[#FF2E93]" : "text-[#F5C542]"}`}>{left}s</b></span>
        <span className="rounded-full bg-white/10 px-3 py-1">Best <b className="text-[#A855F7] tabular-nums">{best ?? "–"}</b></span>
      </div>
      <div
        className="relative h-[320px] select-none overflow-hidden rounded-2xl border border-white/15 bg-[#0D0830] touch-manipulation sm:h-[380px]"
        style={{ backgroundImage: "linear-gradient(rgba(139,92,246,.12) 1px,transparent 1px),linear-gradient(90deg,rgba(139,92,246,.12) 1px,transparent 1px)", backgroundSize: "36px 36px" }}
      >
        <AnimatePresence>
          {bugs.map((b) => (
            <motion.button
              key={b.id}
              type="button"
              aria-label={b.gold ? "Golden bug, 3 points" : "Bug, 1 point"}
              onPointerDown={() => squash(b)}
              initial={{ scale: 0, rotate: -40 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0, opacity: 0, rotate: 60 }}
              transition={{ type: "spring", stiffness: 500, damping: 18 }}
              className={`absolute grid size-14 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-3xl ${b.gold ? "bg-[#F5C542]/25 shadow-[0_0_24px_#F5C542]" : "bg-[#FF2E93]/15 shadow-[0_0_18px_#FF2E93aa]"}`}
              style={{ left: `${b.x}%`, top: `${b.y}%` }}
            >
              {b.gold ? "🐞" : "🐛"}
            </motion.button>
          ))}
        </AnimatePresence>
        {phase !== "play" && (
          <div className="absolute inset-0 grid place-items-center bg-[#07041A]/80 p-6 text-center backdrop-blur-sm">
            <div>
              <p className="font-anton text-3xl tracking-wide">{phase === "over" ? `${score} bugs squashed` : "BUG HUNT"}</p>
              <p className="mx-auto mt-2 max-w-xs text-sm text-white/70">
                {phase === "over" ? (newBest ? "New personal best! 🎉" : "Nice run. Beat your best?") : "Tap the bugs before they vanish. Golden ones are worth 3."}
              </p>
              <button type="button" onClick={start} className="mt-5 cursor-pointer rounded-full bg-gradient-to-r from-[#FF2E93] to-[#A855F7] px-8 py-3 font-bold shadow-[0_8px_30px_-8px_#FF2E93] transition hover:scale-105">
                {phase === "over" ? "Play again" : "Start"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const SYMBOLS = ["⚛️", "🐍", "☕", "🚀", "🧠", "⚡", "🔥", "💻"];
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
      <div className="mb-3 flex items-center justify-between text-sm font-semibold">
        <span className="rounded-full bg-white/10 px-3 py-1">Moves <b className="text-[#22D3EE] tabular-nums">{moves}</b></span>
        <span className="rounded-full bg-white/10 px-3 py-1">Pairs <b className="text-[#F5C542] tabular-nums">{cards.filter((c) => c.matched).length / 2}/8</b></span>
        <span className="rounded-full bg-white/10 px-3 py-1">Best <b className="text-[#A855F7] tabular-nums">{best ?? "–"}</b></span>
      </div>
      <div className="relative">
        <div className="grid grid-cols-4 gap-2.5 sm:gap-3" style={{ perspective: 900 }}>
          {(cards.length ? cards : Array.from({ length: 16 }, (_, i) => ({ id: i, sym: "", matched: false }))).map((c, i) => {
            const shown = open.includes(i) || c.matched;
            return (
              <button
                key={c.id}
                type="button"
                disabled={!cards.length}
                onClick={() => flip(i)}
                aria-label={shown ? c.sym : "Hidden card"}
                className="aspect-square cursor-pointer touch-manipulation"
              >
                <motion.span
                  className="relative block size-full"
                  style={{ transformStyle: "preserve-3d" }}
                  animate={{ rotateY: shown ? 180 : 0 }}
                  transition={{ duration: 0.4 }}
                >
                  <span className="absolute inset-0 grid place-items-center rounded-xl border border-white/15 bg-gradient-to-br from-[#2A1166] to-[#0D0830] text-xl text-[#A855F7] [backface-visibility:hidden]">{"</>"}</span>
                  <span
                    className={`absolute inset-0 grid place-items-center rounded-xl border text-3xl [backface-visibility:hidden] sm:text-4xl ${c.matched ? "border-[#22D3EE] bg-[#22D3EE]/15 shadow-[0_0_20px_#22D3EE66]" : "border-white/25 bg-white/10"}`}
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
          <div className="absolute inset-0 grid place-items-center rounded-2xl bg-[#07041A]/80 p-6 text-center backdrop-blur-sm">
            <div>
              <p className="font-anton text-3xl tracking-wide">{won ? `Cleared in ${moves} moves` : "MEMORY MATCH"}</p>
              <p className="mx-auto mt-2 max-w-xs text-sm text-white/70">{won ? (newBest ? "New personal best! 🎉" : "Smooth. Can you do it in fewer?") : "Flip two cards at a time and match all 8 tech pairs."}</p>
              <button type="button" onClick={start} className="mt-5 cursor-pointer rounded-full bg-gradient-to-r from-[#22D3EE] to-[#A855F7] px-8 py-3 font-bold text-[#07041A] shadow-[0_8px_30px_-8px_#22D3EE] transition hover:scale-105">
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
  { id: "bug", label: "🐛 Bug Hunt" },
  { id: "memory", label: "🧠 Memory Match" },
] as const;

export function Games() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("bug");
  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-white/15 bg-white/[0.04] p-4 shadow-[0_30px_80px_-30px_#A855F7] backdrop-blur sm:p-6">
      <div role="tablist" aria-label="Games" className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-black/30 p-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`cursor-pointer rounded-xl py-2.5 text-sm font-bold transition ${tab === t.id ? "bg-gradient-to-r from-[#FF2E93] to-[#A855F7] text-white" : "text-white/60 hover:text-white"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "bug" ? <BugHunt /> : <MemoryMatch />}
    </div>
  );
}

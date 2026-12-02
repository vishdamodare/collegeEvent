"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";

// Celebration for Atharva University's 50th Project Friday. Shows on every visit until the day after the event.
const SHOW_UNTIL = new Date("2026-12-06T00:00:00+05:30").getTime();
const COLORS = ["#D4A93C", "#F3D77A", "#9F343E", "#1F4FD8", "#FFF4D6", "#E8B923"];

type P = { x: number; y: number; vx: number; vy: number; s: number; r: number; vr: number; c: string; shape: 0 | 1 | 2; life: number };

const make = (x: number, y: number, vx: number, vy: number): P => ({
  x, y, vx, vy, s: 8 + Math.random() * 10, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
  c: COLORS[(Math.random() * COLORS.length) | 0], shape: (Math.random() * 3 | 0) as 0 | 1 | 2, life: 420,
});

/** Tiny canvas confetti: bursts from both bottom corners, then a gold rain. Cancels cleanly on unmount. */
function useConfetti() {
  const ref = useRef<HTMLCanvasElement>(null);
  const parts = useRef<P[]>([]);
  const raf = useRef(0);
  const rainUntil = useRef(0);

  const loop = useCallback(function frame() {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (performance.now() < rainUntil.current && Math.random() < 0.6) {
      for (let i = 0; i < 3; i++) parts.current.push(make(Math.random() * cv.width, -10, (Math.random() - 0.5) * 2, 2 + Math.random() * 3));
    }
    parts.current = parts.current.filter((p) => p.y < cv.height + 30 && p.life > 0);
    for (const p of parts.current) {
      p.vy += 0.12;
      p.vx *= 0.992;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      p.life -= 1;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      if (p.shape === 0) ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      else if (p.shape === 1) { ctx.beginPath(); ctx.arc(0, 0, p.s / 3, 0, 7); ctx.fill(); }
      else { ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = (i * 4 * Math.PI) / 5; ctx.lineTo(Math.cos(a) * p.s / 2, Math.sin(a) * p.s / 2); } ctx.fill(); }
      ctx.restore();
    }
    raf.current = parts.current.length || performance.now() < rainUntil.current ? requestAnimationFrame(frame) : 0;
  }, []);

  const fire = useCallback((rain = true) => {
    const cv = ref.current;
    if (!cv || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    cv.width = innerWidth;
    cv.height = innerHeight;
    for (let i = 0; i < 110; i++) {
      const a = (-Math.PI / 2) + (Math.random() - 0.5) * 0.9, v = 11 + Math.random() * 11;
      parts.current.push(make(0, cv.height, Math.cos(a) * v * 0.9 + 3, Math.sin(a) * v));
      parts.current.push(make(cv.width, cv.height, Math.cos(a) * v * 0.9 - 3, Math.sin(a) * v));
    }
    if (rain) rainUntil.current = performance.now() + 5000;
    if (!raf.current) raf.current = requestAnimationFrame(loop);
  }, [loop]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  return { ref, fire };
}

export function Project50Celebration() {
  const [live] = useState(() => Date.now() <= SHOW_UNTIL);
  const [open, setOpen] = useState(true);
  const { ref, fire } = useConfetti();
  const btn = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!live) return;
    const t = setTimeout(() => fire(), 350);
    const t2 = setTimeout(() => fire(false), 2200);
    return () => { clearTimeout(t); clearTimeout(t2); };
  }, [live, fire]);

  useEffect(() => {
    if (!live || !open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    btn.current?.focus();
    return () => { document.body.style.overflow = prev; removeEventListener("keydown", esc); };
  }, [live, open]);

  if (!live) return null;
  const msg = "★ 50th PROJECT FRIDAY ★ 27 YEARS OF LEGACY, NOW TRANSFORMING INTO UNIVERSITY ★ 4 DEC · 10 AM ★ ATHARVA UNIVERSITY, MUMBAI ";

  return (
    <>
      <style>{`
        @keyframes p50-marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}
        @keyframes p50-shine{0%{background-position:0% 50%}100%{background-position:200% 50%}}
        @keyframes p50-spin{to{transform:rotate(360deg)}}
        @keyframes p50-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
        @media (prefers-reduced-motion:reduce){.p50-anim{animation:none!important}}
      `}</style>

      {/* Stays on the page after the splash is closed */}
      <div className="bg-[#7C282F] text-[#F3D77A] overflow-hidden whitespace-nowrap border-b-2 border-[#D4A93C]" aria-label="Celebrating the 50th Project Friday at Atharva University">
        <div className="p50-anim inline-block py-2 text-xs sm:text-sm font-bold tracking-[0.18em]" style={{ animation: "p50-marquee 28s linear infinite" }}>
          <span>{msg.repeat(4)}</span>
          <span aria-hidden="true">{msg.repeat(4)}</span>
        </div>
      </div>

      <canvas ref={ref} className="pointer-events-none fixed inset-0 z-[70] w-full h-full" aria-hidden="true" />

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Celebrating the 50th Project Friday"
            className="fixed inset-0 z-[60] flex items-center justify-center p-5 overflow-y-auto"
            style={{ background: "radial-gradient(circle at 50% 35%, #FFF8E1 0%, #F6E7B8 45%, #7C282F 130%)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            transition={{ duration: 0.45 }}
          >
            <div className="relative text-center max-w-xl w-full py-8">
              <motion.p initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="text-xs sm:text-sm font-bold tracking-[0.35em] text-[#7C282F]">
                ATHARVA UNIVERSITY · MUMBAI
              </motion.p>

              <button type="button" onClick={() => fire()} aria-label="Fire more confetti" className="relative mx-auto mt-6 block cursor-pointer">
                <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 size-[19rem] sm:size-[23rem]"><span className="p50-anim block size-full rounded-full border-2 border-dashed border-[#D4A93C]/70" style={{ animation: "p50-spin 18s linear infinite" }} /></span>
                <motion.span
                  initial={{ scale: 0, rotate: -25 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 160, damping: 11, delay: 0.3 }}
                  className="p50-anim relative block font-serif font-black leading-none text-[8.5rem] sm:text-[11rem] bg-clip-text text-transparent"
                  style={{ backgroundImage: "linear-gradient(110deg,#9A6B0E,#F3D77A,#C9922A,#FFF4D6,#9A6B0E)", backgroundSize: "200% 100%", animation: "p50-shine 3s linear infinite, p50-pulse 2.4s ease-in-out infinite", filter: "drop-shadow(0 6px 0 rgba(124,40,47,.25))" }}
                >
                  50<sup className="text-[0.32em] align-super">th</sup>
                </motion.span>
              </button>

              <motion.h2 initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.6 }} className="mt-2 font-serif text-3xl sm:text-5xl font-extrabold tracking-wide text-[#7C282F]">
                PROJECT FRIDAY
              </motion.h2>
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} className="mt-3 text-base sm:text-lg font-semibold text-[#1F4FD8]">
                27 years of legacy, now transforming into university
              </motion.p>
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }} className="mt-1 text-sm text-[#5b4a2a]">
                Friday 4 December · 10:00 AM – 12:00 PM · Innovate. Create. Present.
              </motion.p>

              <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 1.3 }} className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
                <Link ref={btn} href="/events/project-friday-50" className="rounded-xl bg-[#7C282F] px-7 py-3.5 text-[15px] font-bold text-[#FFF4D6] shadow-[0_8px_24px_-6px_rgba(124,40,47,.6)] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4FD8]">
                  Join the celebration →
                </Link>
                <button type="button" onClick={() => setOpen(false)} className="rounded-xl border-2 border-[#7C282F] px-7 py-3.5 text-[15px] font-bold text-[#7C282F] cursor-pointer hover:bg-[#7C282F]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4FD8]">
                  Enter campus page
                </button>
              </motion.div>
              <p className="mt-4 text-xs text-[#5b4a2a]/80">Tap the 50 for more confetti</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";

// Celebration for Atharva University's 50th Project Friday. Shows on every visit until the day after the event.
const SHOW_UNTIL = new Date("2026-12-06T00:00:00+05:30").getTime();
const COLORS = ["#F5C542", "#FFE9A0", "#FFFFFF", "#E0556A", "#FFD166", "#C98086"];
const GOLD = "linear-gradient(110deg,#B8860B 0%,#FFE9A0 22%,#F5C542 45%,#FFF6CF 58%,#D9A21F 78%,#B8860B 100%)";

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

/** Counts 0 → 50 with an ease-out so the number "lands" with the first confetti burst. */
function useCountUp(to: number, ms: number, delay: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = requestAnimationFrame(() => setN(to));
      return () => cancelAnimationFrame(id);
    }
    let raf = 0;
    const t0 = performance.now() + delay;
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms));
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms, delay]);
  return n;
}

// Fixed positions so server and browser render identically: [left %, top %, size px, delay s]
const SPARKS: [number, number, number, number][] = [
  [8, 14, 18, 0], [20, 72, 12, 0.6], [14, 40, 10, 1.2], [88, 18, 16, 0.3], [78, 66, 20, 0.9], [92, 44, 11, 1.5],
  [32, 10, 12, 0.4], [66, 8, 14, 1.1], [50, 88, 14, 0.2], [5, 86, 16, 0.8], [95, 88, 12, 1.4], [40, 94, 10, 0.5],
];

const Spark = ({ s }: { s: number }) => (
  <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden="true"><path d="M12 0c.8 6.6 5.4 11.2 12 12-6.6.8-11.2 5.4-12 12-.8-6.6-5.4-11.2-12-12C6.6 11.2 11.2 6.6 12 0Z" fill="#FFE9A0" /></svg>
);

export function Project50Celebration() {
  const [live] = useState(() => Date.now() <= SHOW_UNTIL);
  const [open, setOpen] = useState(true);
  const { ref, fire } = useConfetti();
  const dlg = useRef<HTMLDivElement>(null);
  const count = useCountUp(50, 1500, 500);

  useEffect(() => {
    if (!live) return;
    const t = setTimeout(() => fire(), 1900); // lands as the number reaches 50
    const t2 = setTimeout(() => fire(false), 3600);
    return () => { clearTimeout(t); clearTimeout(t2); };
  }, [live, fire]);

  useEffect(() => {
    if (!live || !open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    dlg.current?.focus(); // focus the dialog itself so screen readers start here, without a focus ring on the button
    return () => { document.body.style.overflow = prev; removeEventListener("keydown", esc); };
  }, [live, open]);

  if (!live) return null;
  const msg = "★ 50th PROJECT FRIDAY ★ 27 YEARS OF LEGACY, NOW TRANSFORMING INTO UNIVERSITY ★ 4 DEC · 10 AM ★ ATHARVA UNIVERSITY, MUMBAI ";
  const title = "PROJECT FRIDAY".split("");

  return (
    <>
      <style>{`
        @keyframes p50-marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}
        @keyframes p50-shine{0%{background-position:0% 50%}100%{background-position:200% 50%}}
        @keyframes p50-spin{to{transform:rotate(360deg)}}
        @keyframes p50-spin-rev{to{transform:rotate(-360deg)}}
        @keyframes p50-breathe{0%,100%{transform:scale(1);opacity:.55}50%{transform:scale(1.08);opacity:.95}}
        @keyframes p50-twinkle{0%,100%{opacity:0;transform:scale(.3) rotate(0)}50%{opacity:1;transform:scale(1) rotate(45deg)}}
        @keyframes p50-btn{0%,100%{box-shadow:0 0 0 0 rgba(245,197,66,.55),0 10px 30px -8px rgba(245,197,66,.7)}50%{box-shadow:0 0 0 12px rgba(245,197,66,0),0 10px 30px -8px rgba(245,197,66,.7)}}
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
            ref={dlg}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="Celebrating the 50th Project Friday"
            className="fixed inset-0 z-[60] outline-none flex items-center justify-center overflow-y-auto overflow-x-hidden p-5"
            style={{ background: "radial-gradient(ellipse at 50% 38%, #9B3340 0%, #5A1620 38%, #2A0A10 72%, #140508 100%)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.04 }}
            transition={{ duration: 0.5 }}
          >
            {/* Slowly turning sunburst behind the number, faded out toward the edges */}
            <div
              aria-hidden="true"
              className="p50-anim pointer-events-none absolute left-1/2 top-[40%] size-[190vmax] -translate-x-1/2 -translate-y-1/2 opacity-40"
              style={{
                background: "repeating-conic-gradient(from 0deg, rgba(245,197,66,.55) 0deg 4deg, transparent 4deg 15deg)",
                WebkitMaskImage: "radial-gradient(circle, #000 0%, transparent 38%)",
                maskImage: "radial-gradient(circle, #000 0%, transparent 38%)",
                animation: "p50-spin 120s linear infinite",
              }}
            />

            {/* Twinkling gold stars */}
            {SPARKS.map(([l, t, s, d], i) => (
              <span key={i} aria-hidden="true" className="p50-anim pointer-events-none absolute opacity-0" style={{ left: `${l}%`, top: `${t}%`, animation: `p50-twinkle 2.8s ease-in-out ${d + 1.2}s infinite` }}>
                <Spark s={s} />
              </span>
            ))}

            <div className="relative z-10 w-full max-w-2xl py-8 text-center">
              <motion.p
                initial={{ y: -16, opacity: 0, letterSpacing: "0.7em" }}
                animate={{ y: 0, opacity: 1, letterSpacing: "0.34em" }}
                transition={{ delay: 0.2, duration: 0.9 }}
                className="text-[11px] sm:text-sm font-bold text-[#F5C542]"
              >
                ATHARVA UNIVERSITY · MUMBAI
              </motion.p>

              {/* The 50, with its rings sized to the number itself so nothing crosses the text below */}
              <button type="button" onClick={() => fire()} aria-label="Fire more confetti" className="relative mx-auto mt-9 block cursor-pointer">
                <span
                  aria-hidden="true"
                  className="absolute left-1/2 top-1/2 size-[17rem] sm:size-[22rem] -translate-x-1/2 -translate-y-1/2"
                  style={{ // fade the arcs out above and below so they frame the number without touching the text around it
                    WebkitMaskImage: "linear-gradient(to bottom, transparent 6%, #000 24%, #000 56%, transparent 68%)",
                    maskImage: "linear-gradient(to bottom, transparent 6%, #000 24%, #000 56%, transparent 68%)",
                  }}
                >
                  <span className="p50-anim absolute inset-0 rounded-full border border-dashed border-[#F5C542]/60" style={{ animation: "p50-spin 40s linear infinite" }} />
                  <span className="p50-anim absolute inset-[9%] rounded-full border-[3px] border-dotted border-[#F5C542]/35" style={{ animation: "p50-spin-rev 30s linear infinite" }} />
                  <span className="p50-anim absolute inset-[18%] rounded-full" style={{ animation: "p50-breathe 3.2s ease-in-out infinite", background: "radial-gradient(circle, rgba(245,197,66,.35), transparent 68%)" }} />
                </span>

                <motion.span
                  initial={{ scale: 0.4, opacity: 0, rotate: -8 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 140, damping: 12, delay: 0.35 }}
                  className="relative block"
                >
                  {/* Invisible "50" holds the width so the number never jiggles while counting */}
                  <span aria-hidden="true" className="invisible block font-serif font-black leading-none tabular-nums text-[9.5rem] sm:text-[13rem]">50</span>
                  <span
                    className="p50-anim absolute inset-0 flex items-center justify-center font-serif font-black leading-none tabular-nums text-[9.5rem] sm:text-[13rem] bg-clip-text text-transparent"
                    style={{ backgroundImage: GOLD, backgroundSize: "200% 100%", animation: "p50-shine 3.5s linear infinite", filter: "drop-shadow(0 0 28px rgba(245,197,66,.5)) drop-shadow(0 6px 0 rgba(60,10,16,.55))" }}
                  >
                    {count}
                  </span>
                  <span className="absolute -right-[0.15em] top-[0.12em] font-serif text-[2.6rem] sm:text-[3.6rem] font-black text-[#F5C542]" style={{ textShadow: "0 3px 0 rgba(60,10,16,.6)" }}>th</span>
                </motion.span>
              </button>

              <h2 className="mt-1 font-serif text-[2rem] sm:text-6xl font-black tracking-[0.06em] text-[#FFF4D6]" aria-label="Project Friday">
                {title.map((ch, i) => (
                  <motion.span
                    key={i}
                    aria-hidden="true"
                    className="inline-block"
                    initial={{ y: 40, opacity: 0, rotateX: -80 }}
                    animate={{ y: 0, opacity: 1, rotateX: 0 }}
                    transition={{ delay: 1.1 + i * 0.045, type: "spring", stiffness: 220, damping: 16 }}
                    style={{ textShadow: "0 4px 18px rgba(0,0,0,.45)" }}
                  >
                    {ch === " " ? " " : ch}
                  </motion.span>
                ))}
              </h2>

              <motion.div initial={{ scaleX: 0, opacity: 0 }} animate={{ scaleX: 1, opacity: 1 }} transition={{ delay: 1.8, duration: 0.7 }} className="mx-auto mt-4 h-px w-40 sm:w-64 bg-gradient-to-r from-transparent via-[#F5C542] to-transparent" />

              <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.95 }} className="mt-4 text-base sm:text-xl font-semibold text-[#FFE9A0]">
                27 years of legacy, now transforming into university
              </motion.p>

              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.15 }} className="mt-4 flex flex-wrap justify-center gap-2">
                {["Fri, 4 December", "10:00 AM – 12:00 PM", "Innovate. Create. Present."].map((t) => (
                  <span key={t} className="rounded-full border border-[#F5C542]/40 bg-black/20 px-3.5 py-1.5 text-[12.5px] sm:text-sm font-medium text-[#FFF4D6] backdrop-blur-sm">{t}</span>
                ))}
              </motion.div>

              <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 2.35 }} className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
                <Link
                  href="/events/project-friday-50"
                  className="p50-anim rounded-full bg-gradient-to-b from-[#FFE08A] to-[#F5C542] px-8 py-4 text-base font-extrabold text-[#4A1219] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  style={{ animation: "p50-btn 2s ease-in-out infinite" }}
                >
                  Join the celebration →
                </Link>
                <button type="button" onClick={() => setOpen(false)} className="rounded-full border-2 border-[#F5C542]/70 px-8 py-4 text-base font-bold text-[#FFE9A0] cursor-pointer hover:bg-[#F5C542]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                  Enter campus page
                </button>
              </motion.div>
              <p className="mt-4 text-xs text-[#FFE9A0]/60">Tap the 50 for more confetti</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

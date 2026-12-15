"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Trophy, X } from "lucide-react";

const COLORS = ["#DC2229", "#F5C542", "#FFE9A0", "#FFFFFF", "#2563EB", "#34D399"];
const GOLD = "linear-gradient(110deg,#B8860B 0%,#FFE9A0 22%,#F5C542 45%,#FFF6CF 58%,#D9A21F 78%,#B8860B 100%)";

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  s: number;
  r: number;
  vr: number;
  c: string;
  shape: 0 | 1 | 2;
  life: number;
};

const makeParticle = (x: number, y: number, vx: number, vy: number): Particle => ({
  x,
  y,
  vx,
  vy,
  s: 8 + Math.random() * 9,
  r: Math.random() * 6,
  vr: (Math.random() - 0.5) * 0.35,
  c: COLORS[(Math.random() * COLORS.length) | 0],
  shape: ((Math.random() * 3) | 0) as 0 | 1 | 2,
  life: 400,
});

function useConfetti() {
  const ref = useRef<HTMLCanvasElement>(null);
  const parts = useRef<Particle[]>([]);
  const raf = useRef(0);
  const rainUntil = useRef(0);

  const loop = useCallback(function frame() {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (performance.now() < rainUntil.current && Math.random() < 0.6) {
      for (let i = 0; i < 3; i++) {
        parts.current.push(makeParticle(Math.random() * cv.width, -10, (Math.random() - 0.5) * 2, 2 + Math.random() * 3));
      }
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
      else if (p.shape === 1) {
        ctx.beginPath();
        ctx.arc(0, 0, p.s / 3, 0, 7);
        ctx.fill();
      } else {
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = (i * 4 * Math.PI) / 5;
          ctx.lineTo((Math.cos(a) * p.s) / 2, (Math.sin(a) * p.s) / 2);
        }
        ctx.fill();
      }
      ctx.restore();
    }
    raf.current = parts.current.length || performance.now() < rainUntil.current ? requestAnimationFrame(frame) : 0;
  }, []);

  const fire = useCallback(
    (rain = true) => {
      const cv = ref.current;
      if (!cv || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      cv.width = innerWidth;
      cv.height = innerHeight;
      for (let i = 0; i < 110; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 0.9;
        const v = 11 + Math.random() * 11;
        parts.current.push(makeParticle(0, cv.height, Math.cos(a) * v * 0.9 + 3, Math.sin(a) * v));
        parts.current.push(makeParticle(cv.width, cv.height, Math.cos(a) * v * 0.9 - 3, Math.sin(a) * v));
      }
      if (rain) rainUntil.current = performance.now() + 4500;
      if (!raf.current) raf.current = requestAnimationFrame(loop);
    },
    [loop],
  );

  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  return { ref, fire };
}

function useCountUp(to: number, ms: number, active: boolean) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = requestAnimationFrame(() => setN(to));
      return () => cancelAnimationFrame(id);
    }
    let raf = 0;
    const t0 = performance.now() + 180;
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms));
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms, active]);
  return n;
}

export function StudentMilestoneCelebration({
  studentCount,
  variant = "admin",
}: {
  studentCount: number;
  variant?: "public" | "admin";
}) {
  const reached = studentCount >= 100;
  const [open, setOpen] = useState(reached);
  const { ref, fire } = useConfetti();
  const dlg = useRef<HTMLDivElement>(null);
  const displayCount = useCountUp(studentCount, 1200, reached && open);
  const isPublic = variant === "public";

  useEffect(() => {
    if (!reached || !open) return;
    const t1 = setTimeout(() => fire(true), 250);
    const t2 = setTimeout(() => fire(false), 1550);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [reached, open, fire]);

  useEffect(() => {
    if (!reached || !open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    dlg.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      removeEventListener("keydown", esc);
    };
  }, [reached, open]);

  if (!reached) return null;

  return (
    <>
      <canvas ref={ref} className="pointer-events-none fixed inset-0 z-[1110] w-full h-full" aria-hidden="true" />

      {/* Persistent milestone strip once 100+ students is reached */}
      <div
        className={
          isPublic
            ? "max-w-[1360px] mx-auto px-4 sm:px-10 mb-4"
            : ""
        }
      >
        <div className="rounded-2xl border border-[#F5C542]/40 bg-gradient-to-r from-[#F5C542]/15 via-[var(--color-lime)]/10 to-[#F5C542]/15 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#F5C542] text-[#0B0B08] flex items-center justify-center shrink-0">
              <Trophy className="w-4.5 h-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className={isPublic ? "text-[13.5px] font-bold text-[var(--color-text-main)]" : "text-[13.5px] font-bold text-sa-fg"}>
                {isPublic
                  ? `100+ Students Milestone · ${studentCount} students on CollegeEvent`
                  : `100 Students Milestone Reached (${studentCount} signed up)`}
              </p>
              <p className={isPublic ? "text-[12px] text-[var(--color-text-muted)]" : "text-[12px] text-sa-fg/65"}>
                {isPublic
                  ? "Thank you for being part of our growing campus community."
                  : "CollegeEvent crossed 100 registered student accounts."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="px-3.5 py-1.5 rounded-full bg-[#F5C542] text-[#0B0B08] text-[12.5px] font-bold hover:brightness-95 transition cursor-pointer shrink-0"
          >
            Celebrate
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={dlg}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={`Celebrating ${studentCount} students on CollegeEvent`}
            className="fixed inset-0 z-[1100] outline-none flex items-center justify-center p-5 bg-[#070914]/92 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 0.35 }}
          >
            <div className="relative w-full max-w-lg rounded-3xl border border-[#F5C542]/35 bg-[#0D1124] p-7 sm:p-9 text-center shadow-[0_30px_90px_-20px_rgba(245,197,66,0.35)]">
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close celebration"
                className="absolute top-4 right-4 w-9 h-9 rounded-full border border-white/15 bg-white/5 text-white/70 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer transition"
              >
                <X className="w-4 h-4" />
              </button>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C542]/40 bg-[#F5C542]/12 px-3 py-1 text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#F5C542]">
                <Trophy className="w-3.5 h-3.5" aria-hidden="true" /> Milestone Unlocked
              </span>

              <button
                type="button"
                onClick={() => fire(true)}
                aria-label="Fire more confetti"
                className="relative mx-auto mt-5 block cursor-pointer"
              >
                <motion.span
                  initial={{ scale: 0.55, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 160, damping: 14, delay: 0.1 }}
                  className="block font-anton leading-none tabular-nums text-[6.2rem] sm:text-[7.5rem] bg-clip-text text-transparent"
                  style={{ backgroundImage: GOLD, backgroundSize: "200% 100%" }}
                >
                  {displayCount}
                </motion.span>
              </button>

              <h2 className="mt-2 font-anton text-[28px] sm:text-[34px] text-white tracking-tight">
                100+ Students on CollegeEvent
              </h2>
              <p className="mt-2 text-[14.5px] text-white/70 max-w-sm mx-auto leading-relaxed">
                {isPublic
                  ? "We just crossed 100 registered students across campuses. Thank you for celebrating this milestone with us."
                  : "You just crossed the 100-student mark. Every visit celebrates hitting triple digits."}
              </p>

              <div className="mt-6 flex flex-col sm:flex-row gap-2.5 justify-center">
                <button
                  type="button"
                  onClick={() => fire(true)}
                  className="px-6 py-3 rounded-full bg-gradient-to-b from-[#FFE08A] to-[#F5C542] text-[#0B0B08] text-[14px] font-extrabold hover:brightness-95 transition cursor-pointer"
                >
                  Pop confetti again
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-6 py-3 rounded-full border border-white/20 text-white text-[14px] font-semibold hover:bg-white/10 transition cursor-pointer"
                >
                  {isPublic ? "Explore events" : "View users list"}
                </button>
              </div>
              <p className="mt-3 text-[11.5px] text-white/45">Tap the number anytime for more confetti</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

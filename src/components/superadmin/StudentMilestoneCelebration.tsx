"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Trophy, X } from "lucide-react";
import { WHATSAPP_URL, WhatsAppIcon } from "@/components/shared/WhatsAppCard";

const COLORS = ["#F5C542", "#FFE9A0", "#FFFFFF", "#DC2229", "#25D366", "#60A5FA"];
const GOLD = "linear-gradient(125deg,#C89B2B 0%,#FFF2B8 28%,#F5C542 52%,#FFF8DC 72%,#C99722 100%)";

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
  s: 7 + Math.random() * 9,
  r: Math.random() * 6,
  vr: (Math.random() - 0.5) * 0.35,
  c: COLORS[(Math.random() * COLORS.length) | 0],
  shape: ((Math.random() * 3) | 0) as 0 | 1 | 2,
  life: 440,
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
        parts.current.push(makeParticle(Math.random() * cv.width, -10, (Math.random() - 0.5) * 2, 2 + Math.random() * 2.8));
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
        const v = 12 + Math.random() * 11;
        parts.current.push(makeParticle(0, cv.height, Math.cos(a) * v * 0.9 + 3, Math.sin(a) * v));
        parts.current.push(makeParticle(cv.width, cv.height, Math.cos(a) * v * 0.9 - 3, Math.sin(a) * v));
      }
      if (rain) rainUntil.current = performance.now() + 5000;
      if (!raf.current) raf.current = requestAnimationFrame(loop);
    },
    [loop],
  );

  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  return { ref, fire };
}

function useCountUp(to: number, ms: number, delay: number, active: boolean) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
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
  }, [to, ms, delay, active]);
  return n;
}

// Keep corner glints strictly in outer viewport margins so they never cross typography
const CORNER_GLINTS: [number, number, number, number][] = [
  [6, 7, 13, 0],
  [90, 9, 11, 0.8],
  [8, 90, 12, 1.4],
  [91, 88, 14, 0.4],
];

const StarSpark = ({ s }: { s: number }) => (
  <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden="true">
    <path d="M12 0c.8 6.6 5.4 11.2 12 12-6.6.8-11.2 5.4-12 12-.8-6.6-5.4-11.2-12-12C6.6 11.2 11.2 6.6 12 0Z" fill="#FFE9A0" />
  </svg>
);

const SEEN_KEY = "ce_100_students_celebration_seen_v1";
const AUTO_CLOSE_MS = 6500;

export function StudentMilestoneCelebration({
  studentCount,
  variant = "admin",
}: {
  studentCount: number;
  variant?: "public" | "admin";
}) {
  const [preview, setPreview] = useState(false);
  const reached = studentCount >= 100 || preview;
  const shownCount = preview && studentCount < 100 ? 100 : studentCount;
  const [open, setOpen] = useState(false);
  const [autoClose, setAutoClose] = useState(false);
  const { ref, fire } = useConfetti();
  const dlg = useRef<HTMLDivElement>(null);
  const displayCount = useCountUp(shownCount, 1300, 260, reached && open);
  const isPublic = variant === "public";

  useEffect(() => {
    if (typeof window === "undefined") return;
    const isPreview = new URLSearchParams(window.location.search).get("celebrate100") === "1";
    if (isPreview) {
      const id = requestAnimationFrame(() => {
        setPreview(true);
        setAutoClose(true);
        setOpen(true);
      });
      return () => cancelAnimationFrame(id);
    }
    if (studentCount < 100) return;
    let alreadySeen = false;
    try {
      alreadySeen = window.localStorage.getItem(SEEN_KEY) === "1";
      if (!alreadySeen) window.localStorage.setItem(SEEN_KEY, "1");
    } catch {
      // Ignore storage access errors in restricted browsing modes
    }
    if (!alreadySeen) {
      const id = requestAnimationFrame(() => {
        setAutoClose(true);
        setOpen(true);
      });
      return () => cancelAnimationFrame(id);
    }
  }, [studentCount]);

  useEffect(() => {
    if (!reached || !open) return;
    const t1 = setTimeout(() => fire(true), 1550);
    const t2 = setTimeout(() => fire(false), 3200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [reached, open, fire]);

  // Automatically close the initial celebration cleanly into the homepage so it never blocks browsing
  useEffect(() => {
    if (!reached || !open || !autoClose) return;
    const timer = setTimeout(() => setOpen(false), AUTO_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [reached, open, autoClose]);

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
      <style>{`
        @keyframes ce100-shine{0%{background-position:0% 50%}100%{background-position:200% 50%}}
        @keyframes ce100-spin{to{transform:rotate(360deg)}}
        @keyframes ce100-spin-rev{to{transform:rotate(-360deg)}}
        @keyframes ce100-breathe{0%,100%{transform:scale(1);opacity:.5}50%{transform:scale(1.07);opacity:.85}}
        @keyframes ce100-twinkle{0%,100%{opacity:0;transform:scale(.4) rotate(0)}50%{opacity:.75;transform:scale(1) rotate(45deg)}}
        @media (prefers-reduced-motion:reduce){.ce100-anim{animation:none!important}}
      `}</style>

      <canvas ref={ref} className="pointer-events-none fixed inset-0 z-[1110] w-full h-full" aria-hidden="true" />

      {/* Compact post-celebration bar */}
      <div className={isPublic ? "max-w-[1360px] mx-auto px-4 sm:px-10 pt-6 sm:pt-8" : ""}>
        <div className="rounded-2xl border border-[#F5C542]/40 bg-[var(--color-card)] px-3.5 py-2.5 sm:px-4 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-[#F5C542] text-[#0B0B08] flex items-center justify-center shrink-0">
              <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <p className={`text-[13px] font-semibold truncate ${isPublic ? "text-[var(--color-text-main)]" : "text-sa-fg"}`}>
              {shownCount}+ Students{" "}
              <span className={`font-normal ${isPublic ? "text-[var(--color-text-muted)]" : "text-sa-fg/65"}`}>
                · Get fest &amp; hackathon alerts
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 ml-auto">
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#25D366] text-[#04361B] text-[12px] font-extrabold hover:brightness-95 transition whitespace-nowrap"
            >
              <WhatsAppIcon className="w-3.5 h-3.5" />
              WhatsApp <span aria-hidden="true">→</span>
            </a>
            <button
              type="button"
              onClick={() => {
                setAutoClose(false);
                setOpen(true);
              }}
              className="px-3 py-1.5 rounded-full bg-[#F5C542] text-[#0B0B08] text-[12px] font-extrabold hover:brightness-95 transition cursor-pointer whitespace-nowrap"
            >
              Celebrate
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={dlg}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={`Celebrating ${shownCount} students on CollegeEvent`}
            className="fixed inset-0 z-[1100] outline-none flex items-center justify-center overflow-y-auto overflow-x-hidden px-4 py-8 sm:p-8"
            style={{
              background:
                "radial-gradient(ellipse 90% 55% at 50% 24%, rgba(220,34,41,0.22) 0%, rgba(29,78,216,0.16) 36%, #070914 78%)",
              backgroundColor: "#070914",
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.4 }}
          >
            {/* Subtle auto-advance hairline when opening homepage automatically */}
            {autoClose && (
              <motion.span
                aria-hidden="true"
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: AUTO_CLOSE_MS / 1000, ease: "linear" }}
                className="fixed top-0 inset-x-0 h-[2px] origin-left bg-gradient-to-r from-[#F5C542] via-[#FFE9A0] to-[#25D366] z-30"
              />
            )}

            {/* Outer corner glints only */}
            {CORNER_GLINTS.map(([l, t, s, d], i) => (
              <span
                key={i}
                aria-hidden="true"
                className="ce100-anim pointer-events-none fixed opacity-0"
                style={{ left: `${l}%`, top: `${t}%`, animation: `ce100-twinkle 3.6s ease-in-out ${d + 0.8}s infinite` }}
              >
                <StarSpark s={s} />
              </span>
            ))}

            {/* Close button */}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close celebration"
              className="fixed top-4 right-4 sm:top-6 sm:right-6 z-20 w-10 h-10 rounded-full border border-white/15 bg-white/[0.06] text-white/75 hover:text-white hover:bg-white/[0.14] backdrop-blur-md flex items-center justify-center cursor-pointer transition"
            >
              <X className="w-4.5 h-4.5" />
            </button>

            <div className="relative z-10 w-full max-w-lg mx-auto text-center">
              {/* Top pill badge */}
              <motion.div
                initial={{ y: -10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.1, duration: 0.5 }}
                className="inline-flex items-center gap-2 rounded-full border border-[#F5C542]/30 bg-[#F5C542]/[0.08] px-3.5 py-1.5 backdrop-blur-sm"
              >
                <Trophy className="w-3.5 h-3.5 text-[#F5C542]" aria-hidden="true" />
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FFE9A0]">
                  CollegeEvent Milestone
                </span>
              </motion.div>

              {/* Centerpiece numeral with light burst centered directly behind 100 */}
              <button
                type="button"
                onClick={() => {
                  setAutoClose(false);
                  fire(true);
                }}
                aria-label="Fire more confetti"
                className="relative mx-auto mt-6 mb-2 block cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5C542] rounded-3xl"
              >
                {/* Radial conic sheen + orbital rings centered exactly on the digits */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 size-[19rem] sm:size-[24rem] -translate-x-1/2 -translate-y-1/2"
                  style={{
                    WebkitMaskImage: "radial-gradient(circle, #000 18%, rgba(0,0,0,0.45) 48%, transparent 72%)",
                    maskImage: "radial-gradient(circle, #000 18%, rgba(0,0,0,0.45) 48%, transparent 72%)",
                  }}
                >
                  <span
                    className="ce100-anim absolute inset-0 rounded-full opacity-30"
                    style={{
                      background:
                        "repeating-conic-gradient(from 0deg, rgba(245,197,66,.45) 0deg 3deg, transparent 3deg 18deg)",
                      animation: "ce100-spin 120s linear infinite",
                    }}
                  />
                  <span
                    className="ce100-anim absolute inset-[14%] rounded-full border border-[#F5C542]/25"
                    style={{ animation: "ce100-spin 45s linear infinite" }}
                  />
                  <span
                    className="ce100-anim absolute inset-[23%] rounded-full border border-dashed border-[#F5C542]/40"
                    style={{ animation: "ce100-spin-rev 32s linear infinite" }}
                  />
                  <span
                    className="ce100-anim absolute inset-[26%] rounded-full"
                    style={{
                      animation: "ce100-breathe 3.5s ease-in-out infinite",
                      background: "radial-gradient(circle, rgba(245,197,66,.32), transparent 70%)",
                    }}
                  />
                </span>

                <motion.span
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 170, damping: 16, delay: 0.15 }}
                  className="relative inline-flex items-start px-3"
                >
                  <span className="relative font-anton font-extrabold leading-[0.9] tracking-[-0.04em] tabular-nums text-[6.5rem] sm:text-[9.5rem]">
                    <span aria-hidden="true" className="invisible">
                      100
                    </span>
                    <span
                      className="ce100-anim absolute inset-0 flex items-center justify-center bg-clip-text text-transparent"
                      style={{
                        backgroundImage: GOLD,
                        backgroundSize: "200% 100%",
                        animation: "ce100-shine 4s linear infinite",
                        filter: "drop-shadow(0 10px 28px rgba(245,197,66,.32))",
                      }}
                    >
                      {displayCount}
                    </span>
                  </span>
                  <span className="font-anton font-bold text-[2.4rem] sm:text-[3.4rem] leading-none text-[#F5C542] mt-1.5 ml-0.5">
                    +
                  </span>
                </motion.span>
              </button>

              {/* Editorial headline */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.5 }}
              >
                <h2 className="font-anton text-[28px] sm:text-[38px] font-bold tracking-[-0.025em] text-white leading-tight">
                  Students Across Campuses
                </h2>
                <p className="mt-2 text-[14px] sm:text-[15.5px] text-white/70 max-w-md mx-auto leading-relaxed">
                  Mumbai · Pune · Bengaluru — verified college fests, hackathons &amp; competitions in one place.
                </p>
              </motion.div>

              {/* Clean Glass WhatsApp Community Card */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.75, duration: 0.5 }}
                className="mt-6 rounded-3xl border border-white/12 bg-white/[0.05] backdrop-blur-md p-5 sm:p-6 text-left shadow-[0_24px_60px_-24px_rgba(0,0,0,0.75)]"
              >
                <div className="flex items-start gap-3.5">
                  <span className="w-11 h-11 rounded-2xl bg-[#25D366] text-[#04361B] flex items-center justify-center shrink-0">
                    <WhatsAppIcon className="w-6 h-6" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[16px] sm:text-[17px] font-bold text-white leading-snug">
                      Join our WhatsApp community
                    </h3>
                    <p className="mt-1 text-[13px] sm:text-[13.5px] text-white/70 leading-relaxed">
                      Get hackathon drops, prize pool updates, and registration links before spots fill up.
                    </p>
                  </div>
                </div>

                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3.5 text-[14.5px] sm:text-[15px] font-extrabold text-[#04361B] hover:brightness-95 active:scale-[0.99] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <WhatsAppIcon className="w-4.5 h-4.5 shrink-0" />
                  <span>Join WhatsApp Community</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
              </motion.div>

              {/* Subtle secondary dismiss link */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1, duration: 0.45 }}
                className="mt-5 flex justify-center"
              >
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-white/80 hover:text-white transition cursor-pointer px-4 py-1.5 rounded-full hover:bg-white/[0.06]"
                >
                  <span>{isPublic ? "Continue to CollegeEvent" : "Back to Users"}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

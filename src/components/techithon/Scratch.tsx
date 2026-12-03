"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Bit = { x: number; y: number; vx: number; vy: number; w: number; h: number; rot: number; vr: number; c: string; life: number };

const BRUSH = 26; // radius of the scratch in pixels
const NEEDED = 0.5; // share of the foil that must be gone to reveal everything

// A coin as the cursor, so it feels like scratching with something
const COIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='44' height='44'%3E%3Ccircle cx='22' cy='22' r='19' fill='%23FFD25A' stroke='%23111' stroke-width='3'/%3E%3Ccircle cx='22' cy='22' r='12' fill='none' stroke='%23C98F10' stroke-width='3'/%3E%3C/svg%3E\") 22 22, crosshair";

/**
 * The prize hides under gold foil you scratch off with a finger, mouse or coin.
 * Strokes are continuous, flakes of foil fall as you rub, and a burst of confetti finishes it.
 * The prize text is always in the page for screen readers, and a button reveals it for keyboard users.
 */
export function ScratchPrize({ children, confetti }: { children: React.ReactNode; confetti: string[] }) {
  const box = useRef<HTMLDivElement>(null);
  const foil = useRef<HTMLCanvasElement>(null);
  const fx = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const bits = useRef<Bit[]>([]);
  const raf = useRef(0);
  const moves = useRef(0);
  const touched = useRef(false);
  const [revealed, setRevealed] = useState(false);
  const [pct, setPct] = useState(0);

  /** One animation loop for everything that falls: foil flakes while scratching, confetti when done. */
  const animate = useCallback(() => {
    cancelAnimationFrame(raf.current);
    const loop = () => {
      const cv = fx.current, ctx = cv?.getContext("2d");
      if (!cv || !ctx) return;
      ctx.clearRect(0, 0, cv.width, cv.height);
      bits.current = bits.current.filter((b) => b.life > 0 && b.y < cv.height + 40);
      for (const b of bits.current) {
        b.life--; b.vy += 0.32; b.x += b.vx; b.y += b.vy; b.vx *= 0.99; b.rot += b.vr;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot); ctx.fillStyle = b.c; ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); ctx.restore();
      }
      if (bits.current.length) raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
  }, []);

  const fitFx = () => {
    const cv = fx.current, el = box.current;
    if (cv && el) { cv.width = el.clientWidth; cv.height = el.clientHeight; }
  };

  const reveal = useCallback(() => {
    setRevealed(true);
    setPct(100);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    fitFx();
    const w = fx.current?.width ?? 600, h = fx.current?.height ?? 400;
    for (let i = 0; i < 130; i++) {
      const a = Math.random() * Math.PI * 2, v = 6 + Math.random() * 11;
      bits.current.push({ x: w / 2, y: h / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5, w: 6 + Math.random() * 8, h: 4 + Math.random() * 6, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: confetti[i % confetti.length], life: 110 + Math.random() * 50 });
    }
    animate();
  }, [animate, confetti]);

  // Paint the foil: metal gradient, fine grain, diagonal brushing and embossed lettering
  useEffect(() => {
    const cv = foil.current, el = box.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !el || !ctx) return;
    let w0 = 0;
    const paint = () => {
      const { width: w, height: h } = el.getBoundingClientRect();
      if (touched.current && Math.abs(w - w0) < 2) return; // never repaint over a scratched card
      w0 = w;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#E9B73B"); g.addColorStop(0.22, "#FFE79A"); g.addColorStop(0.42, "#E2A92A"); g.addColorStop(0.62, "#FFF0B8"); g.addColorStop(0.82, "#D99A1E"); g.addColorStop(1, "#F5C95A");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      // brushed lines
      for (let i = 0; i < h; i += 3) { ctx.fillStyle = `rgba(${i % 6 ? "255,255,255" : "120,80,0"},${0.05 + (i % 9) * 0.004})`; ctx.fillRect(0, i, w, 1); }
      // grain
      for (let i = 0; i < (w * h) / 90; i++) { ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,.14)" : "rgba(90,55,0,.12)"; ctx.fillRect(Math.random() * w, Math.random() * h, 1.4, 1.4); }
      // embossed text: highlight below-right, shadow above-left, then the face
      const size = Math.max(26, Math.min(w / 9, 58));
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = `900 ${size}px system-ui, sans-serif`;
      ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.fillText("SCRATCH HERE", w / 2 + 2, h / 2 - 14 + 2);
      ctx.fillStyle = "rgba(80,50,0,.45)"; ctx.fillText("SCRATCH HERE", w / 2 - 2, h / 2 - 14 - 2);
      ctx.fillStyle = "#9A6A0C"; ctx.fillText("SCRATCH HERE", w / 2, h / 2 - 14);
      ctx.font = `700 ${Math.max(14, Math.min(w / 26, 21))}px system-ui, sans-serif`;
      ctx.fillStyle = "rgba(70,45,0,.8)"; ctx.fillText("to see what you can win", w / 2, h / 2 + size * 0.55);
    };
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(el);
    return () => { ro.disconnect(); cancelAnimationFrame(raf.current); };
  }, []);

  /** Share of foil gone, sampled sparsely so it stays cheap. */
  const cleared = () => {
    const cv = foil.current, ctx = cv?.getContext("2d");
    if (!cv || !ctx) return 0;
    const { data } = ctx.getImageData(0, 0, cv.width, cv.height);
    let gone = 0, total = 0;
    for (let i = 3; i < data.length; i += 4 * 53) { total++; if (data[i] < 40) gone++; }
    return gone / total;
  };

  const stroke = (x: number, y: number) => {
    const cv = foil.current, ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    // the context is already scaled by devicePixelRatio, so draw in CSS pixels
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.lineWidth = BRUSH * 2;
    ctx.beginPath();
    const from = last.current ?? { x, y };
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    last.current = { x, y };
    // flakes of foil fall away from the scratch
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (fx.current && fx.current.width !== box.current?.clientWidth) fitFx();
      for (let i = 0; i < 2; i++) bits.current.push({ x, y, vx: (Math.random() - 0.5) * 3, vy: -1 - Math.random() * 2, w: 4 + Math.random() * 5, h: 3 + Math.random() * 4, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.5, c: Math.random() > 0.5 ? "#F2C14E" : "#FFE79A", life: 50 });
      if (bits.current.length < 140) animate();
    }
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === "mouse" && e.buttons === 0) { last.current = null; return; }
    if (e.pointerType !== "mouse" && !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = e.currentTarget.getBoundingClientRect();
    touched.current = true;
    // use every intermediate point the browser recorded, so fast swipes stay smooth
    const pts = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const p of pts.length ? pts : [e.nativeEvent]) stroke(p.clientX - r.left, p.clientY - r.top);
    if (++moves.current % 6 === 0) {
      const c = cleared();
      setPct(Math.min(99, Math.round((c / NEEDED) * 100)));
      if (c >= NEEDED) reveal();
    }
  };

  return (
    <div ref={box} className="relative overflow-hidden rounded-3xl">
      <div className="relative z-0">{children}</div>
      <canvas
        ref={foil}
        aria-hidden="true"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = null; const r = e.currentTarget.getBoundingClientRect(); touched.current = true; stroke(e.clientX - r.left, e.clientY - r.top); }}
        onPointerMove={onMove}
        onPointerUp={() => { last.current = null; }}
        onPointerCancel={() => { last.current = null; }}
        className={`absolute inset-0 z-10 size-full touch-none transition-opacity duration-700 ${revealed ? "pointer-events-none opacity-0" : "opacity-100"}`}
        style={{ cursor: COIN }}
      />
      {/* a sheen that sweeps across the foil until it is touched */}
      {!revealed && pct === 0 && (
        <span aria-hidden className="pointer-events-none absolute inset-0 z-[11] overflow-hidden rounded-3xl">
          <span className="tt-sheen absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/60 to-transparent" />
        </span>
      )}
      <canvas ref={fx} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 size-full" />
      {!revealed && (
        <>
          <p aria-live="off" className="pointer-events-none absolute left-4 top-4 z-30 rounded-full bg-black/75 px-3 py-1 text-sm font-bold text-white">
            {pct === 0 ? "Scratch with your finger or mouse" : `${pct}% scratched`}
          </p>
          <button
            type="button"
            onClick={reveal}
            className="absolute bottom-4 right-4 z-30 cursor-pointer rounded-full bg-black/80 px-4 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Reveal it
          </button>
        </>
      )}
    </div>
  );
}

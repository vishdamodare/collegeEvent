"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Bit = { x: number; y: number; vx: number; vy: number; r: number; c: string; life: number };

/** A short burst of confetti on a canvas that sits over the card. */
function burst(cv: HTMLCanvasElement, colors: string[]) {
  const ctx = cv.getContext("2d");
  if (!ctx || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const w = (cv.width = cv.clientWidth), h = (cv.height = cv.clientHeight);
  const bits: Bit[] = Array.from({ length: 110 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 110 + Math.random();
    const v = 5 + Math.random() * 9;
    return { x: w / 2, y: h / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4, r: 3 + Math.random() * 5, c: colors[i % colors.length], life: 90 + Math.random() * 40 };
  });
  let raf = 0;
  const frame = () => {
    ctx.clearRect(0, 0, w, h);
    let alive = 0;
    for (const b of bits) {
      if (b.life-- <= 0) continue;
      alive++;
      b.vy += 0.25; b.x += b.vx; b.y += b.vy; b.vx *= 0.99;
      ctx.fillStyle = b.c;
      ctx.fillRect(b.x, b.y, b.r * 1.6, b.r);
    }
    if (alive) raf = requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, w, h);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}

/**
 * The prize hides under gold foil you scratch off with a finger or mouse.
 * The prize text is always in the page for screen readers, and a button reveals it for keyboard users.
 */
export function ScratchPrize({ children, confetti }: { children: React.ReactNode; confetti: string[] }) {
  const box = useRef<HTMLDivElement>(null);
  const foil = useRef<HTMLCanvasElement>(null);
  const fx = useRef<HTMLCanvasElement>(null);
  const [revealed, setRevealed] = useState(false);
  const moves = useRef(0);

  const reveal = useCallback(() => {
    setRevealed(true);
    if (fx.current) burst(fx.current, confetti);
  }, [confetti]);

  useEffect(() => {
    const cv = foil.current, el = box.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !el || !ctx) return;
    const paint = () => {
      const { width: w, height: h } = el.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#F2C14E"); g.addColorStop(0.45, "#FFE9A6"); g.addColorStop(0.7, "#D9A21F"); g.addColorStop(1, "#F2C14E");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "rgba(60,40,0,.13)";
      for (let x = -h; x < w; x += 22) { ctx.save(); ctx.translate(x, 0); ctx.rotate(Math.PI / 4); ctx.fillRect(0, 0, 8, h * 2); ctx.restore(); }
      ctx.fillStyle = "rgba(40,25,0,.8)";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = `800 ${Math.max(20, Math.min(w / 11, 46))}px system-ui, sans-serif`;
      ctx.fillText("SCRATCH HERE", w / 2, h / 2 - 12);
      ctx.font = `600 ${Math.max(13, Math.min(w / 28, 18))}px system-ui, sans-serif`;
      ctx.fillText("to see what you can win", w / 2, h / 2 + 24);
    };
    paint();
    const ro = new ResizeObserver(() => { if (!revealed) paint(); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [revealed]);

  /** How much of the foil is gone? Sampled sparsely so it stays cheap. */
  const cleared = () => {
    const cv = foil.current, ctx = cv?.getContext("2d");
    if (!cv || !ctx) return 0;
    const { data } = ctx.getImageData(0, 0, cv.width, cv.height);
    let clear = 0, total = 0;
    for (let i = 3; i < data.length; i += 4 * 61) { total++; if (data[i] < 40) clear++; }
    return clear / total;
  };

  const scratch = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === "mouse" && e.buttons === 0) return;
    const cv = foil.current, ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const r = cv.getBoundingClientRect();
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(e.clientX - r.left, e.clientY - r.top, 30, 0, Math.PI * 2);
    ctx.fill();
    if (++moves.current % 10 === 0 && cleared() > 0.5) reveal();
  };

  return (
    <div ref={box} className="relative overflow-hidden rounded-3xl">
      <div className="relative z-0">{children}</div>
      <canvas
        ref={foil}
        aria-hidden="true"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); scratch(e); }}
        onPointerMove={scratch}
        className={`absolute inset-0 z-10 size-full cursor-crosshair touch-none transition-opacity duration-700 ${revealed ? "pointer-events-none opacity-0" : "opacity-100"}`}
      />
      <canvas ref={fx} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 size-full" />
      {!revealed && (
        <button
          type="button"
          onClick={reveal}
          className="absolute bottom-3 right-3 z-30 cursor-pointer rounded-md bg-black/80 px-3 py-1.5 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Reveal it
        </button>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef } from "react";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

type Ball = { x: number; y: number; vx: number; vy: number; r: number; label: string; tone: string; rot: number };

const ITEMS: [string, number, string][] = [
  ["BUILD IT", 1.45, "c"], ["HTML", 1.1, "b"], ["CSS", 1, "a"], ["JS", 0.9, "c"], ["WIN", 1.15, "paper"], ["BUILD", 1.2, "b"],
  ["</>", 0.85, "a"], ["{ }", 0.75, "paper"], ["UI", 0.7, "c"], ["404", 0.8, "b"], ["PLAY", 0.95, "a"], ["'27", 1.05, "c"],
];

/** Physics pit: balls fall, collide, and can be grabbed and thrown. Colours follow the live palette. */
export function Playground() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shake = useRef<() => void>(() => {});

  useEffect(() => {
    const cv = canvas.current, ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    let w = 0, h = 0, raf = 0, balls: Ball[] = [], held: Ball | null = null, px = 0, py = 0, frame = 0;
    let colors: Record<string, [string, string]> = {};
    const readColors = () => {
      const s = getComputedStyle(cv);
      const v = (n: string) => s.getPropertyValue(n).trim() || "#888";
      colors = { a: [v("--a"), v("--a-ink")], b: [v("--b"), v("--b-ink")], c: [v("--c"), v("--c-ink")], paper: [v("--paper"), v("--ink")] };
    };

    const setup = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const nw = cv.clientWidth, nh = cv.clientHeight;
      if (nw === w && nh === h) return;
      w = nw; h = nh;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const base = Math.max(30, Math.min(w / 14, 68));
      balls = ITEMS.map(([label, size, tone], i) => ({
        label, tone, r: base * size, rot: 0,
        x: (((i * 0.37) % 1) * 0.8 + 0.1) * w, y: -i * base * 1.4, vx: (i % 2 ? 1 : -1) * 2, vy: 0,
      }));
      if (reduced()) balls.forEach((b, i) => { b.y = h - b.r - Math.floor(i / 6) * base * 2.2; b.x = ((i % 6) + 0.5) * (w / 6); });
      readColors();
    };

    const step = () => {
      for (const b of balls) {
        if (b === held) continue;
        b.vy += 0.55; b.vx *= 0.995; b.vy *= 0.995;
        b.x += b.vx; b.y += b.vy; b.rot += b.vx / b.r;
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.75; }
        if (b.x > w - b.r) { b.x = w - b.r; b.vx = -Math.abs(b.vx) * 0.75; }
        if (b.y > h - b.r) { b.y = h - b.r; b.vy = -Math.abs(b.vy) * 0.62; b.vx *= 0.97; if (Math.abs(b.vy) < 1) b.vy = 0; }
      }
      // push overlapping balls apart and exchange momentum along the line between them
      for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i], b = balls[j];
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, min = a.r + b.r;
        if (d >= min) continue;
        const nx = dx / d, ny = dy / d, over = min - d;
        const wa = a === held ? 0 : b === held ? 1 : 0.5, wb = 1 - wa;
        a.x -= nx * over * wa; a.y -= ny * over * wa; b.x += nx * over * wb; b.y += ny * over * wb;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < 0) {
          const k = rel * 0.85;
          if (a !== held) { a.vx += k * nx; a.vy += k * ny; }
          if (b !== held) { b.vx -= k * nx; b.vy -= k * ny; }
        }
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const b of balls) {
        const [bg, fg] = colors[b.tone];
        ctx.save(); ctx.translate(b.x, b.y);
        ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fillStyle = bg; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,.55)"; ctx.stroke();
        ctx.rotate(b.rot);
        ctx.fillStyle = fg; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = `900 ${Math.min(b.r * 0.62, (b.r * 2.5) / b.label.length)}px system-ui, sans-serif`;
        ctx.fillText(b.label, 0, 2);
        ctx.restore();
      }
    };

    const loop = () => {
      if (++frame % 30 === 0) readColors(); // picks up the Remix button
      step(); draw();
      raf = requestAnimationFrame(loop);
    };

    const at = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const down = (e: PointerEvent) => {
      const [x, y] = at(e);
      held = [...balls].reverse().find((b) => Math.hypot(b.x - x, b.y - y) <= b.r) ?? null;
      if (!held) return;
      px = x; py = y; held.vx = 0; held.vy = 0;
      cv.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!held) return;
      const [x, y] = at(e);
      held.vx = x - px; held.vy = y - py; held.x = x; held.y = y; px = x; py = y;
    };
    const up = (e: PointerEvent) => {
      // a tap (no drag) kicks the ball upwards, so phones can play without dragging
      if (held && Math.hypot(held.vx, held.vy) < 2 && e.type === "pointerup") { held.vy = -18; held.vx = (Math.random() - 0.5) * 12; }
      held = null;
    };
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    shake.current = () => balls.forEach((b) => { b.vx = (Math.random() - 0.5) * 34; b.vy = -12 - Math.random() * 18; });

    setup(); draw();
    const ro = new ResizeObserver(() => { setup(); draw(); });
    ro.observe(cv);
    // only simulate while the pit is on screen
    const io = new IntersectionObserver(([en]) => {
      cancelAnimationFrame(raf);
      if (en.isIntersecting && !reduced()) raf = requestAnimationFrame(loop);
    });
    io.observe(cv);

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      cv.removeEventListener("pointerdown", down); cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerup", up); cv.removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <div className="relative">
      <canvas ref={canvas} role="img" aria-label="Bouncing balls labelled HTML, CSS, JS, WIN and BUILD IT that you can throw around" className="block h-[72svh] max-h-[640px] min-h-[420px] w-full cursor-grab touch-pan-y active:cursor-grabbing" />
      <button type="button" onClick={() => shake.current()} className="absolute right-4 top-4 cursor-pointer rounded-full bg-[var(--sun)] px-6 py-3 font-bold text-[var(--ink)] shadow-lg transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--paper)]">
        Shake it
      </button>
    </div>
  );
}

/** Shapes burst wherever you click or tap, anywhere on the page. */
export function ClickBurst() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = canvas.current, ctx = cv?.getContext("2d");
    if (!cv || !ctx || reduced()) return;
    type Bit = { x: number; y: number; vx: number; vy: number; s: number; r: number; kind: number; c: string; life: number };
    const colors = ["#FF5A2D", "#FFC21F", "#2B3CFF", "#F4F3EE", "#111218"];
    let bits: Bit[] = [], raf = 0, sx = 0, sy = 0;

    const loop = () => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      bits = bits.filter((b) => b.life > 0);
      for (const b of bits) {
        b.life--; b.vy += 0.35; b.x += b.vx; b.y += b.vy; b.r += 0.18;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.globalAlpha = Math.max(0, Math.min(1, b.life / 18)); ctx.fillStyle = b.c;
        ctx.beginPath();
        if (b.kind === 0) ctx.arc(0, 0, b.s / 2, 0, Math.PI * 2);
        else if (b.kind === 1) ctx.rect(-b.s / 2, -b.s / 2, b.s, b.s);
        else { ctx.moveTo(0, -b.s / 1.6); ctx.lineTo(b.s / 1.6, b.s / 2); ctx.lineTo(-b.s / 1.6, b.s / 2); }
        ctx.fill(); ctx.restore();
      }
      raf = bits.length ? requestAnimationFrame(loop) : 0;
    };

    const down = (e: PointerEvent) => { sx = e.clientX; sy = e.clientY; };
    const up = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 10) return; // a drag or a swipe, not a click
      if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; }
      for (let i = 0; i < 18; i++) {
        const a = (Math.PI * 2 * i) / 18, v = 4 + Math.random() * 6;
        bits.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, s: 7 + Math.random() * 9, r: Math.random() * 6, kind: i % 3, c: colors[i % colors.length], life: 38 + Math.random() * 16 });
      }
      bits = bits.slice(-140);
      if (!raf) raf = requestAnimationFrame(loop);
    };
    addEventListener("pointerdown", down, { passive: true });
    addEventListener("pointerup", up, { passive: true });
    return () => { cancelAnimationFrame(raf); removeEventListener("pointerdown", down); removeEventListener("pointerup", up); };
  }, []);

  return <canvas ref={canvas} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[90]" />;
}

/** Tilts its children with the speed and direction of scrolling, then springs back. */
export function ScrollSkew({ children }: { children: React.ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reduced()) return;
    let last = scrollY, skew = 0, raf = 0;
    const loop = () => {
      const v = scrollY - last;
      last = scrollY;
      skew += (Math.max(-9, Math.min(9, v * 0.25)) - skew) * 0.12;
      if (el.current) el.current.style.transform = `skewY(${(skew * 0.35).toFixed(2)}deg) skewX(${(-skew).toFixed(2)}deg)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <div ref={el}>{children}</div>;
}

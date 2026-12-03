"use client";

import { useEffect, useRef } from "react";

const GLYPHS = "01<>/{}[]()=;#$&*+-".split("");
const COLORS = ["#FF2E93", "#A855F7", "#22D3EE", "#F5C542"];

/**
 * Falling "code rain" behind the hero. Pauses when the tab is hidden, draws one still frame for reduced motion,
 * and sizes itself to its parent so it never costs more than the hero area.
 */
export function CodeRain({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const SIZE = 18;
    let cols = 0, drops: number[] = [], raf = 0, last = 0, w = 0, h = 0;

    const fit = () => {
      const r = cv.parentElement!.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / SIZE);
      drops = Array.from({ length: cols }, () => Math.random() * -40);
    };

    const draw = (t: number) => {
      if (t - last < 55 && !reduce) { raf = requestAnimationFrame(draw); return; }
      last = t;
      // translucent wipe leaves a fading trail
      ctx.fillStyle = "rgba(7,4,26,0.16)";
      ctx.fillRect(0, 0, w, h);
      ctx.font = `${SIZE - 2}px Menlo, Monaco, monospace`;
      for (let i = 0; i < cols; i++) {
        const y = drops[i] * SIZE;
        ctx.fillStyle = COLORS[(i * 7 + (drops[i] | 0)) % COLORS.length];
        ctx.globalAlpha = 0.55;
        ctx.fillText(GLYPHS[(Math.random() * GLYPHS.length) | 0], i * SIZE, y);
        ctx.globalAlpha = 1;
        if (y > h && Math.random() > 0.975) drops[i] = 0;
        drops[i] += 0.6 + (i % 5) * 0.08;
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    };

    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduce) raf = requestAnimationFrame(draw);
    };

    fit();
    ctx.fillStyle = "#07041A";
    ctx.fillRect(0, 0, w, h);
    if (reduce) for (let k = 0; k < 40; k++) draw(k * 100);
    else raf = requestAnimationFrame(draw);
    const ro = new ResizeObserver(fit);
    ro.observe(cv.parentElement!);
    document.addEventListener("visibilitychange", onVis);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener("visibilitychange", onVis); };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={`absolute inset-0 size-full ${className}`} />;
}

/** A soft pink-to-cyan glow that follows the mouse (mouse devices only; hidden on touch). */
export function CursorGlow() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, x = innerWidth / 2, y = innerHeight / 3;
    const move = (e: MouseEvent) => {
      x = e.clientX; y = e.clientY;
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0;
        if (ref.current) ref.current.style.transform = `translate3d(${x - 260}px, ${y - 260}px, 0)`;
      });
    };
    addEventListener("mousemove", move, { passive: true });
    return () => { removeEventListener("mousemove", move); cancelAnimationFrame(raf); };
  }, []);
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[1] hidden size-[520px] rounded-full opacity-60 mix-blend-screen [@media(hover:hover)_and_(pointer:fine)]:block"
      style={{ background: "radial-gradient(circle, rgba(168,85,247,.35), rgba(34,211,238,.12) 45%, transparent 70%)", willChange: "transform" }}
    />
  );
}

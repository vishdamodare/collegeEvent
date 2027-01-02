"use client";

import { useEffect, useRef } from "react";
import { NEW_YEAR_THEME_ENABLED } from "@/lib/seasonal-theme";

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  colorIdx: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  color: string;
  glow: boolean;
}

const DARK_SPARKS = [
  "229, 193, 88",  // Champagne Gold
  "243, 223, 155", // Pale Champagne
  "167, 139, 250", // Royal Violet
  "129, 140, 248", // Indigo Spark
  "248, 250, 252", // Starlight White
];

const LIGHT_SPARKS = [
  "197, 155, 39",  // Burnished Gold
  "67, 56, 202",   // Royal Indigo
  "124, 58, 237",  // Amethyst
  "180, 130, 30",  // Warm Gold
  "15, 23, 42",    // Obsidian Ink
];

/**
 * Celebratory New Year 2027 atmosphere:
 * - Opening 3-burst firework salvo + soft-glow bokeh sky (non-blocking canvas)
 * - Replayable anytime via `window.dispatchEvent(new Event("collegeevent:fireworks"))`
 * - Adapts cleanly to Light & Dark modes and respects prefers-reduced-motion
 */
export function NewYearAtmosphere() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!NEW_YEAR_THEME_ENABLED) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let started = false;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize, { passive: true });

    const isNarrow = width < 640;
    const starCount = isNarrow ? 14 : Math.min(36, Math.max(18, Math.floor(width / 48)));
    const stars: Star[] = Array.from({ length: starCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 1.5,
      phase: Math.random() * Math.PI * 2,
      speed: 0.015 + Math.random() * 0.024,
      colorIdx: i % DARK_SPARKS.length,
    }));

    const particles: BurstParticle[] = [];

    const spawnFirework = (xRatio?: number, yRatio?: number, countOverride?: number) => {
      const isLight = document.documentElement.getAttribute("data-theme") === "light";
      const palette = isLight ? LIGHT_SPARKS : DARK_SPARKS;
      const cx = width * (xRatio ?? 0.14 + Math.random() * 0.72);
      const cy = height * (yRatio ?? 0.1 + Math.random() * 0.36);
      const baseColor = palette[Math.floor(Math.random() * palette.length)];
      const secondaryColor = palette[Math.floor(Math.random() * palette.length)];
      const count = countOverride ?? (isNarrow ? 18 : 26 + Math.floor(Math.random() * 14));

      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
        const speed = 1.1 + Math.random() * 2.4;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: isLight ? 0.58 : 0.85,
          decay: 0.0095 + Math.random() * 0.0065,
          size: 1.4 + Math.random() * 1.7,
          color: i % 3 === 0 ? secondaryColor : baseColor,
          glow: i % 2 === 0,
        });
      }
    };

    const launchSalvo = () => {
      const salvoCount = isNarrow ? 20 : 36;
      spawnFirework(0.22, 0.22, salvoCount);
      setTimeout(() => spawnFirework(0.78, 0.2, salvoCount), 240);
      setTimeout(() => spawnFirework(0.5, 0.14, salvoCount + 6), 500);
    };

    let frameCount = 0;
    let lastDraw = 0;

    const tick = (now: number) => {
      animId = requestAnimationFrame(tick);
      if (document.hidden) return;
      // Cap decorative canvas loop to ~30fps so it stays light on mobile CPUs
      if (now - lastDraw < 33) return;
      lastDraw = now;

      ctx.clearRect(0, 0, width, height);
      const isLight = document.documentElement.getAttribute("data-theme") === "light";
      const palette = isLight ? LIGHT_SPARKS : DARK_SPARKS;

      frameCount++;
      if (frameCount % 95 === 0 && particles.length < (isNarrow ? 90 : 160)) {
        spawnFirework();
      }

      for (const s of stars) {
        s.phase += s.speed * 1.8;
        const alpha = (0.14 + 0.34 * (0.5 + 0.5 * Math.sin(s.phase))) * (isLight ? 0.5 : 0.88);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${palette[s.colorIdx]}, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * 1.6;
        p.y += p.vy * 1.6;
        p.vx *= 0.96;
        p.vy = p.vy * 0.96 + 0.024;
        p.alpha -= p.decay * 1.5;

        if (p.alpha <= 0.02) {
          particles.splice(i, 1);
          continue;
        }

        if (p.glow) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 3.2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${p.color}, ${(p.alpha * 0.24).toFixed(3)})`;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${p.alpha.toFixed(3)})`;
        ctx.fill();
      }
    };

    const startLoop = () => {
      if (started) return;
      started = true;
      launchSalvo();
      animId = requestAnimationFrame(tick);
    };

    // Defer decorative canvas loop until after initial hydration & LCP settle
    const idleWin = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleId: number | undefined;
    const timerId = window.setTimeout(startLoop, 2200);
    if (idleWin.requestIdleCallback) {
      idleId = idleWin.requestIdleCallback(() => startLoop(), { timeout: 2200 });
    }

    const onTriggerFireworks = () => {
      startLoop();
      launchSalvo();
    };
    window.addEventListener("collegeevent:fireworks", onTriggerFireworks);

    return () => {
      window.clearTimeout(timerId);
      if (idleId !== undefined && idleWin.cancelIdleCallback) idleWin.cancelIdleCallback(idleId);
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("collegeevent:fireworks", onTriggerFireworks);
    };
  }, []);

  if (!NEW_YEAR_THEME_ENABLED) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5]"
    />
  );
}

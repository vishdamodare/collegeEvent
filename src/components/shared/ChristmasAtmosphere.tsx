"use client";

import { useEffect, useRef } from "react";
import { CHRISTMAS_THEME_ENABLED } from "@/lib/seasonal-theme";

interface Flake {
  x: number;
  y: number;
  r: number;
  depth: number; // 0 = far, 1 = mid, 2 = near
  speedY: number;
  drift: number;
  phase: number;
  phaseSpeed: number;
  rot: number;
  rotSpeed: number;
  opacity: number;
  isCrystal: boolean;
}

/**
 * Refined, natural Winter Wonderland snowfall behind the interface.
 * Crisp snowflakes with a delicate soft glow and parallax depth—no heavy
 * bokeh blobs or distracting shapes over cards and text.
 */
export function ChristmasAtmosphere() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!CHRISTMAS_THEME_ENABLED) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reducedMotion = motionQuery.matches;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let isLight = document.documentElement.getAttribute("data-theme") === "light";
    const themeObserver = new MutationObserver(() => {
      isLight = document.documentElement.getAttribute("data-theme") === "light";
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });

    const count = width < 640 ? 26 : 48;
    const flakes: Flake[] = Array.from({ length: count }, (_, idx) => {
      const depth = idx % 3;
      const isCrystal = idx % 8 === 0;
      const r = isCrystal
        ? 3.2 + depth * 0.7
        : 1.1 + depth * 0.85 + Math.random() * 0.7;

      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r,
        depth,
        speedY: 0.32 + depth * 0.28 + Math.random() * 0.22,
        drift: (Math.random() - 0.5) * 0.16,
        phase: Math.random() * Math.PI * 2,
        phaseSpeed: 0.008 + Math.random() * 0.008,
        rot: Math.random() * Math.PI,
        rotSpeed: (Math.random() - 0.5) * 0.01,
        opacity: 0.28 + depth * 0.18 + Math.random() * 0.16,
        isCrystal,
      };
    });

    const drawCrystal = (x: number, y: number, r: number, rot: number, stroke: string) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 0.9;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const angle = (i * Math.PI) / 3;
        const dx = Math.cos(angle) * r;
        const dy = Math.sin(angle) * r;
        ctx.moveTo(-dx, -dy);
        ctx.lineTo(dx, dy);
      }
      ctx.stroke();
      ctx.restore();
    };

    let rafId = 0;

    const drawFrame = (animate: boolean) => {
      ctx.clearRect(0, 0, width, height);

      // Subtle soft glow on flakes without turning them into hazy blobs
      ctx.shadowBlur = isLight ? 4 : 8;
      ctx.shadowColor = isLight ? "rgba(148, 175, 210, 0.45)" : "rgba(220, 235, 255, 0.65)";

      const rgb = isLight ? "140, 165, 198" : "245, 248, 255";
      const alphaScale = isLight ? 0.62 : 1;

      for (const f of flakes) {
        if (animate) {
          f.phase += f.phaseSpeed;
          f.rot += f.rotSpeed;
          f.y += f.speedY;
          f.x += f.drift + Math.sin(f.phase) * (0.22 + f.depth * 0.12);

          if (f.y > height + 12) {
            f.y = -12;
            f.x = Math.random() * width;
          }
          if (f.x > width + 12) f.x = -12;
          if (f.x < -12) f.x = width + 12;
        }

        const alpha = f.opacity * alphaScale;

        if (f.isCrystal) {
          drawCrystal(f.x, f.y, f.r, f.rot, `rgba(${rgb}, ${alpha * 0.9})`);
        } else {
          ctx.fillStyle = `rgba(${rgb}, ${alpha})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.shadowBlur = 0;
    };

    if (reducedMotion) {
      drawFrame(false);
    } else {
      const render = () => {
        if (!document.hidden) {
          drawFrame(true);
        }
        rafId = requestAnimationFrame(render);
      };
      rafId = requestAnimationFrame(render);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      themeObserver.disconnect();
    };
  }, []);

  if (!CHRISTMAS_THEME_ENABLED) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[1] pointer-events-none select-none"
    />
  );
}

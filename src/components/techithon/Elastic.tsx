"use client";

import { useEffect, useRef } from "react";

/**
 * Headline whose letters stretch and thicken as the pointer (or a finger) passes near them, and ripple gently on their own.
 * Uses the variable font's width and weight axes. Still and normal for people who prefer reduced motion.
 */
export function ElasticTitle({ text, className = "" }: { text: string; className?: string }) {
  const wrap = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = wrap.current;
    if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const letters = [...root.querySelectorAll<HTMLElement>("[data-l]")];
    let px = -9999, py = -9999, raf = 0;
    const t0 = performance.now();

    const move = (e: PointerEvent) => { px = e.clientX; py = e.clientY; };
    const leave = () => { px = -9999; py = -9999; };
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerdown", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    // a finger lifting (or a scroll taking over) must release the letters, or they stay stretched
    const lift = (e: PointerEvent) => { if (e.pointerType !== "mouse") leave(); };
    addEventListener("pointerup", lift, { passive: true });
    addEventListener("pointercancel", lift, { passive: true });

    const frame = (t: number) => {
      // read every position first, then write: avoids layout thrash
      const rects = letters.map((el) => el.getBoundingClientRect());
      // how far letters may widen: little on a phone, so the word can never run off the screen
      const stretch = innerWidth < 640 ? 16 : 72;
      letters.forEach((el, i) => {
        const r = rects[i];
        const d = Math.hypot(px - (r.left + r.width / 2), (py - (r.top + r.height / 2)) * 0.55);
        const near = Math.max(0, 1 - d / 260);
        const ripple = 0.5 + 0.5 * Math.sin((t - t0) / 650 + i * 0.6);
        const k = Math.min(1, near + ripple * 0.3 * (1 - near));
        el.style.fontVariationSettings = `"wdth" ${Math.round(70 + k * stretch)}, "wght" ${Math.round(780 + k * 120)}`;
        el.style.setProperty("--k", near.toFixed(2));
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", move);
      removeEventListener("pointerdown", move);
      document.removeEventListener("pointerleave", leave);
      removeEventListener("pointerup", lift);
      removeEventListener("pointercancel", lift);
    };
  }, []);

  return (
    <span ref={wrap} className={`tt-display whitespace-nowrap ${className}`} role="text" aria-label={text}>
      {text.split("").map((c, i) => (
        <span
          key={i}
          data-l
          aria-hidden="true"
          className="tt-letter inline-block"
          style={{ fontVariationSettings: '"wdth" 76, "wght" 800' }}
        >
          {c}
        </span>
      ))}
    </span>
  );
}

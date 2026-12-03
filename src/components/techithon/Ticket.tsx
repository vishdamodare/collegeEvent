"use client";

import { useRef } from "react";

/**
 * A card that tilts towards the pointer and catches the light, like a holographic trading card.
 * Written to CSS variables on one element, so there is no re-render while moving.
 */
export function TiltCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const el = useRef<HTMLDivElement>(null);

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const node = el.current;
    if (!node || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = node.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    node.style.setProperty("--rx", `${((0.5 - y) * 12).toFixed(2)}deg`);
    node.style.setProperty("--ry", `${((x - 0.5) * 14).toFixed(2)}deg`);
    node.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    node.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    node.style.setProperty("--sheen", "1");
  };
  const leave = () => {
    const node = el.current;
    if (!node) return;
    node.style.setProperty("--rx", "0deg");
    node.style.setProperty("--ry", "0deg");
    node.style.setProperty("--sheen", "0");
  };

  return (
    <div style={{ perspective: 1100 }}>
      <div
        ref={el}
        onPointerMove={move}
        onPointerLeave={leave}
        onPointerCancel={leave}
        className={`relative transition-transform duration-200 ease-out will-change-transform ${className}`}
        style={{ transform: "rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg))", transformStyle: "preserve-3d" }}
      >
        {children}
        {/* light that follows the pointer */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
          style={{
            opacity: "var(--sheen,0)",
            background:
              "radial-gradient(circle at var(--mx,50%) var(--my,50%), rgba(255,255,255,.65), rgba(255,255,255,0) 38%), conic-gradient(from 210deg at var(--mx,50%) var(--my,50%), rgba(255,90,45,.22), rgba(255,194,31,.22), rgba(43,60,255,.22), rgba(255,90,45,.22))",
            mixBlendMode: "overlay",
          }}
        />
      </div>
    </div>
  );
}

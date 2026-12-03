"use client";

import { useEffect, useRef, useState } from "react";

type Thing = { x: number; y: number; kind: "bug" | "HTML" | "CSS" | "JS"; got?: boolean };
const TOKENS = ["HTML", "CSS", "JS"] as const;

/**
 * TECHITHON Run: jump over bugs, collect HTML, CSS and JS. Collect all three to unlock registration.
 * Tap, click, Space or the up arrow to jump.
 */
export function Runner({ onUnlock }: { onUnlock: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<"idle" | "play" | "over" | "won">("idle");
  const [score, setScore] = useState(0);
  const [got, setGot] = useState<string[]>([]);
  const [best, setBest] = useState<number | null>(null);
  const jumpRef = useRef<() => void>(() => {});
  const startRef = useRef<() => void>(() => {});

  useEffect(() => {
    const t = setTimeout(() => { try { const v = localStorage.getItem("tt27-run-best"); if (v) setBest(Number(v)); } catch {} }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const cv = canvas.current, ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    let w = 0, h = 0, raf = 0, running = false;
    let py = 0, vy = 0, speed = 6, dist = 0, spawnIn = 60, things: Thing[] = [], have = new Set<string>(), sc = 0, legs = 0;
    const PX = 70, SIZE = 38;
    let col = { bg: "#111", ink: "#fff", pop: "#f50", sun: "#fc2", a: "#23f", paper: "#eee" };
    const readCol = () => {
      const s = getComputedStyle(cv);
      const v = (n: string, d: string) => s.getPropertyValue(n).trim() || d;
      col = { bg: v("--d", "#111"), ink: v("--d-ink", "#eee"), pop: v("--pop", "#f50"), sun: v("--sun", "#fc2"), a: v("--a", "#23f"), paper: v("--paper", "#eee") };
    };
    const fit = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const floor = () => h - 46;

    const reset = () => {
      py = 0; vy = 0; speed = 6; dist = 0; spawnIn = 50; things = []; have = new Set(); sc = 0;
      setGot([]); setScore(0);
    };
    const jump = () => { if (running && py <= 0.5) vy = 13.5; };
    jumpRef.current = jump;

    const spawn = () => {
      const missing = TOKENS.filter((k) => !have.has(k));
      if (Math.random() < 0.62 || !missing.length) things.push({ x: w + 30, y: 0, kind: "bug" });
      else things.push({ x: w + 30, y: 70 + Math.random() * 60, kind: missing[Math.floor(Math.random() * missing.length)] });
      spawnIn = Math.max(34, 90 - speed * 4 + Math.random() * 50);
    };

    const end = (won: boolean) => {
      running = false;
      cancelAnimationFrame(raf);
      const s = Math.floor(sc);
      try {
        const prev = Number(localStorage.getItem("tt27-run-best") || 0);
        if (s > prev) { localStorage.setItem("tt27-run-best", String(s)); setBest(s); }
      } catch {}
      setScore(s);
      setPhase(won ? "won" : "over");
    };

    const draw = () => {
      ctx.fillStyle = col.bg; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = col.ink; ctx.globalAlpha = 0.12;
      for (let x = -((dist * 2) % 40); x < w; x += 40) { ctx.beginPath(); ctx.moveTo(x, floor()); ctx.lineTo(x - 30, h); ctx.stroke(); }
      ctx.globalAlpha = 1;
      ctx.fillStyle = col.ink; ctx.fillRect(0, floor(), w, 3);
      for (const t of things) {
        if (t.got) continue;
        const y = floor() - t.y;
        if (t.kind === "bug") {
          ctx.fillStyle = col.pop;
          ctx.beginPath(); ctx.ellipse(t.x, y - 16, 15, 17, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = col.pop; ctx.lineWidth = 3;
          for (const k of [-1, 1]) for (const yy of [-22, -14, -6]) { ctx.beginPath(); ctx.moveTo(t.x + k * 12, y + yy); ctx.lineTo(t.x + k * 22, y + yy - 4); ctx.stroke(); }
        } else {
          const tw = 18 + t.kind.length * 12;
          ctx.fillStyle = t.kind === "HTML" ? col.sun : t.kind === "CSS" ? col.a : col.paper;
          ctx.beginPath(); ctx.roundRect(t.x - tw / 2, y - 34, tw, 30, 15); ctx.fill();
          ctx.fillStyle = t.kind === "CSS" ? col.paper : "#111";
          ctx.font = "900 15px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText(t.kind, t.x, y - 19);
        }
      }
      const y = floor() - py;
      ctx.fillStyle = col.sun;
      ctx.beginPath(); ctx.roundRect(PX - SIZE / 2, y - SIZE - 8, SIZE, SIZE, 9); ctx.fill();
      ctx.fillStyle = "#111";
      ctx.beginPath(); ctx.arc(PX + 5, y - SIZE + 6, 4, 0, Math.PI * 2); ctx.arc(PX + 14, y - SIZE + 6, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col.sun; ctx.lineWidth = 5; ctx.lineCap = "round";
      const sw = py > 0.5 ? 0 : Math.sin(legs) * 7;
      ctx.beginPath(); ctx.moveTo(PX - 7, y - 8); ctx.lineTo(PX - 7 + sw, y); ctx.moveTo(PX + 7, y - 8); ctx.lineTo(PX + 7 - sw, y); ctx.stroke();
      ctx.fillStyle = col.ink; ctx.font = "800 18px system-ui, sans-serif"; ctx.textAlign = "right"; ctx.textBaseline = "top";
      ctx.fillText(String(Math.floor(sc)), w - 16, 14);
    };

    const step = () => {
      vy -= 0.75; py = Math.max(0, py + vy); if (py === 0) vy = 0;
      speed = Math.min(14, speed + 0.004); dist += speed; sc += speed * 0.05; legs += speed * 0.06;
      if (--spawnIn <= 0) spawn();
      for (const t of things) {
        t.x -= speed;
        if (t.got) continue;
        const dx = Math.abs(t.x - PX);
        if (t.kind === "bug") {
          if (dx < 28 && py < 30) return end(false);
        } else if (dx < 34 && Math.abs((floor() - t.y - 19) - (floor() - py - SIZE / 2 - 8)) < 38) {
          t.got = true; have.add(t.kind); sc += 50; setGot([...have]);
          if (have.size === TOKENS.length) { draw(); return end(true); }
        }
      }
      things = things.filter((t) => t.x > -60);
    };
    const loop = () => { step(); if (running) { draw(); raf = requestAnimationFrame(loop); } };

    startRef.current = () => {
      readCol(); fit(); reset(); running = true; setPhase("play");
      cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
      cv.focus();
    };

    readCol(); fit(); draw();
    const ro = new ResizeObserver(() => { fit(); draw(); });
    ro.observe(cv);
    const key = (e: KeyboardEvent) => {
      if (!running || document.activeElement !== cv) return;
      if (e.code === "Space" || e.key === "ArrowUp") { e.preventDefault(); jump(); }
    };
    addEventListener("keydown", key);
    return () => { running = false; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener("keydown", key); };
  }, []);

  return (
    <div className="relative">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-sm font-semibold">
        <span>Collect: {TOKENS.map((t) => <span key={t} className={`ml-2 rounded-full px-2.5 py-1 ${got.includes(t) ? "bg-[var(--sun)] text-[var(--ink)]" : "bg-black/20 opacity-70"}`}>{t}</span>)}</span>
        <span className="opacity-80">Best {best ?? "none"}</span>
      </div>
      <div className="relative">
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="TECHITHON Run game. Press Space or tap to jump."
        onPointerDown={() => jumpRef.current()}
        className="block h-[300px] w-full cursor-pointer touch-manipulation rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sun)] sm:h-[340px]"
      />
      {phase !== "play" && (
        <div className="absolute inset-0 grid place-items-center rounded-xl bg-black/70 p-6 text-center text-white">
          <div>
            <p className="tt-display tt-wide text-2xl sm:text-4xl">
              {phase === "idle" ? "TECHITHON Run" : phase === "won" ? "Registration unlocked" : `${score} points`}
            </p>
            <p className="mx-auto mt-2 max-w-xs text-sm opacity-85">
              {phase === "idle" ? "Jump over the bugs. Grab HTML, CSS and JS to unlock your ticket." : phase === "won" ? "You collected the whole stack. Your ticket is one tap away." : "A bug got you. Try again?"}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {phase === "won" && (
                <button type="button" onClick={onUnlock} className="cursor-pointer rounded-full bg-[var(--sun)] px-7 py-3 font-bold text-[var(--ink)] transition hover:scale-105">
                  Register free
                </button>
              )}
              <button type="button" onClick={() => startRef.current()} className="cursor-pointer rounded-full bg-white px-7 py-3 font-bold text-black transition hover:scale-105">
                {phase === "idle" ? "Start running" : "Play again"}
              </button>
            </div>
            <p className="mt-4 text-xs opacity-70">Tap or press Space to jump</p>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Runner } from "@/components/techithon/Runner";

const reduced = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

const TITLE = "TECHITHON'27";

/**
 * Opening shot, once per browser session: the title is cut out of a TECHITHON photo, then the camera dives through
 * the letter I and the photo fills the screen. Calls onDone as the curtain lifts. Any key, click or tap skips it.
 */
export function Intro({ onDone }: { onDone: () => void }) {
  const [show, setShow] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const mask = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; }, [onDone]);

  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem("tt27-intro") === "1"; } catch {}
    if (seen || reduced()) { done.current(); return; }
    const t = setTimeout(() => setShow(true), 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!show) return;
    const el = box.current, m = mask.current;
    if (!el || !m) return;
    let finished = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const finish = () => {
      if (finished) return;
      finished = true;
      try { sessionStorage.setItem("tt27-intro", "1"); } catch {}
      done.current();
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: "ease-out", fill: "forwards" }).finished.then(() => setShow(false));
    };
    timers.push(setTimeout(() => {
      // dive through the middle of the I
      const i = m.querySelector<HTMLElement>("[data-dive]")!.getBoundingClientRect();
      m.style.transformOrigin = `${i.left + i.width / 2}px ${i.top + i.height / 2}px`;
      m.animate([{ transform: "scale(1)" }, { transform: "scale(90)" }], { duration: 1400, easing: "cubic-bezier(.75,0,.2,1)", fill: "forwards" });
      el.querySelectorAll("[data-fade]").forEach((n) => n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" }));
    }, 1500));
    timers.push(setTimeout(finish, 2550));
    const skip = () => finish();
    addEventListener("keydown", skip); addEventListener("pointerdown", skip);
    return () => { timers.forEach(clearTimeout); removeEventListener("keydown", skip); removeEventListener("pointerdown", skip); };
  }, [show]);

  if (!show) return null;
  return (
    <div ref={box} className="fixed inset-0 z-[200] overflow-hidden bg-black" aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/campuses/atharva-techithon-2026.jpg" alt="" className="tt-kb absolute inset-0 size-full object-cover" />
      {/* black sheet with white letters, multiplied over the photo: the letters become windows */}
      <div ref={mask} className="absolute inset-0 grid place-items-center bg-black will-change-transform" style={{ mixBlendMode: "multiply" }}>
        <p className="tt-display tt-tight whitespace-nowrap px-4 text-[clamp(2.4rem,13.5vw,17rem)] leading-none text-white">
          {TITLE.split("").map((c, i) => (
            <span key={i} data-dive={i === 4 ? "" : undefined} className="tt-rise inline-block" style={{ "--i": i } as React.CSSProperties}>{c}</span>
          ))}
        </p>
      </div>
      <p data-fade className="tt-up absolute inset-x-0 top-[calc(50%-clamp(2.4rem,13.5vw,17rem)*0.5-3.5rem)] text-center text-sm font-semibold tracking-wide text-white/85 sm:text-lg" style={{ "--d": ".5s" } as React.CSSProperties}>
        Atharva University, Mumbai presents
      </p>
      <p data-fade className="absolute inset-x-0 bottom-6 text-center text-xs text-white/50">Tap to skip</p>
    </div>
  );
}

/** Giant words that zoom past as you scroll through a pinned chapter. */
export function Cinema({ words }: { words: string[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0);
  const [still, setStill] = useState(false);
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const el = box.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      setP(Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(read); };
    raf = requestAnimationFrame(() => { setStill(reduced()); read(); });
    addEventListener("scroll", on, { passive: true });
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", on); };
  }, []);

  const n = words.length;
  return (
    <div ref={box} style={{ height: `${n * 90 + 60}svh` }} className="relative bg-[var(--ink)] text-[var(--paper)]">
      <div className="sticky top-0 flex h-[100svh] items-center justify-center overflow-hidden">
        {words.map((w, i) => {
          // each word owns a slice of the scroll: grows from small, fills the screen, then blows past the camera
          const local = p * n - i;
          const scale = still ? 1 : 0.25 + Math.max(0, local) ** 2 * 6;
          const fade = local < -0.3 ? 0 : local < 0 ? 1 + local / 0.3 : local > 0.85 ? Math.max(0, 1 - (local - 0.85) / 0.15) : 1;
          const opacity = still ? (Math.min(n - 1, Math.floor(p * n)) === i ? 1 : 0) : fade;
          return (
            <p key={w} aria-hidden={opacity < 0.5} className="tt-display tt-tight absolute whitespace-nowrap text-[clamp(4rem,18vw,16rem)] leading-none"
              style={{ transform: `scale(${scale})`, opacity, color: `var(--${["sun", "pop", "paper", "c"][i % 4]})` }}>
              {w}
            </p>
          );
        })}
        <div className="absolute inset-x-0 bottom-0 h-1.5 bg-white/10"><div className="h-full bg-[var(--sun)]" style={{ width: `${p * 100}%` }} /></div>
      </div>
    </div>
  );
}

type Win = { id: string; title: string; x: number; y: number; w: number; open: boolean };

/** TECHITHON OS: a desktop with draggable windows and a dock. On phones the windows stack. */
export function Desktop({ onRegister, registered, countdown, about }: {
  onRegister: () => void; registered: boolean; countdown: React.ReactNode; about: React.ReactNode;
}) {
  const [wins, setWins] = useState<Win[]>([
    { id: "run", title: "techithon-run.exe", x: 3, y: 5, w: 55, open: true },
    { id: "reg", title: "register.exe", x: 61, y: 4, w: 36, open: true },
    { id: "about", title: "atharva-university.txt", x: 63, y: 50, w: 33, open: true },
  ]);
  const [order, setOrder] = useState(["about", "reg", "run"]);
  const desk = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; dx: number; dy: number } | null>(null);
  const [wide, setWide] = useState(false);
  const [clock, setClock] = useState("");

  useEffect(() => {
    const mq = matchMedia("(min-width: 1024px)");
    const on = () => setWide(mq.matches);
    const tick = () => setClock(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }));
    const first = setTimeout(() => { on(); tick(); }, 0);
    mq.addEventListener("change", on);
    const t = setInterval(tick, 15000);
    return () => { clearTimeout(first); mq.removeEventListener("change", on); clearInterval(t); };
  }, []);

  const front = (id: string) => setOrder((o) => (o[o.length - 1] === id ? o : [...o.filter((x) => x !== id), id]));
  const show = (id: string, open = true) => { setWins((ws) => ws.map((w) => (w.id === id ? { ...w, open } : w))); if (open) front(id); };

  const startDrag = (e: React.PointerEvent, w: Win) => {
    if (!wide || !desk.current) return;
    const r = desk.current.getBoundingClientRect();
    drag.current = { id: w.id, dx: ((e.clientX - r.left) / r.width) * 100 - w.x, dy: ((e.clientY - r.top) / r.height) * 100 - w.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    front(w.id);
  };
  const moveDrag = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !desk.current) return;
    const r = desk.current.getBoundingClientRect();
    const x = Math.min(85, Math.max(-5, ((e.clientX - r.left) / r.width) * 100 - d.dx));
    const y = Math.min(85, Math.max(0, ((e.clientY - r.top) / r.height) * 100 - d.dy));
    setWins((ws) => ws.map((w) => (w.id === d.id ? { ...w, x, y } : w)));
  };

  const body: Record<string, React.ReactNode> = {
    run: <Runner onUnlock={onRegister} />,
    reg: (
      <div>
        <p className="text-lg font-bold">TECHITHON&apos;27, Friday 4 December</p>
        <p className="mt-1 opacity-80">Atharva University, Mumbai. Free for all students.</p>
        <div className="my-5 origin-left scale-[.72] sm:scale-[.8]">{countdown}</div>
        <button type="button" onClick={onRegister} className="w-full cursor-pointer rounded-xl bg-[var(--sun)] px-6 py-4 text-lg font-bold text-[var(--ink)] transition hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]">
          {registered ? "Open my ticket" : "Register free"}
        </button>
      </div>
    ),
    about,
  };

  const dock = [
    { id: "run", label: "TECHITHON Run", glyph: "▶" }, { id: "reg", label: "Register", glyph: "✓" },
{ id: "about", label: "Atharva University", glyph: "A" },
  ];

  return (
    <div className="overflow-hidden rounded-[1.6rem] border-4 border-[var(--ink)] bg-[var(--b)] shadow-[12px_12px_0_var(--ink)]">
      <div className="flex items-center justify-between bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-[var(--paper)]">
        <span>TECHITHON OS</span>
        <span className="tabular-nums opacity-80">{clock}</span>
      </div>
      <div
        ref={desk}
        onPointerMove={moveDrag}
        onPointerUp={() => (drag.current = null)}
        className="relative flex flex-col gap-4 p-3 sm:p-5 lg:block lg:h-[780px] lg:p-0"
        style={{ backgroundImage: "radial-gradient(circle at 1px 1px, color-mix(in srgb, var(--b-ink) 22%, transparent) 1.5px, transparent 0)", backgroundSize: "26px 26px" }}
      >
        {wins.filter((w) => w.open).map((w) => (
          <section
            key={w.id}
            aria-label={w.title}
            onPointerDown={() => front(w.id)}
            className="overflow-hidden rounded-xl border-[3px] border-[var(--ink)] bg-[var(--paper)] text-[var(--ink)] shadow-[6px_6px_0_var(--ink)] lg:absolute"
            style={wide ? { left: `${w.x}%`, top: `${w.y}%`, width: `${w.w}%`, zIndex: order.indexOf(w.id) + 1 } : undefined}
          >
            <header onPointerDown={(e) => startDrag(e, w)} className="flex items-center gap-2 border-b-[3px] border-[var(--ink)] bg-[var(--c)] px-3 py-2 text-[var(--c-ink)] lg:cursor-grab lg:touch-none lg:active:cursor-grabbing">
              <button type="button" onPointerDown={(e) => e.stopPropagation()} onClick={() => show(w.id, false)} aria-label={`Close ${w.title}`} className="size-4 cursor-pointer rounded-full border-2 border-[var(--ink)] bg-[var(--pop)]" />
              <span className="size-4 rounded-full border-2 border-[var(--ink)] bg-[var(--sun)]" />
              <span className="ml-2 truncate font-mono text-sm font-bold">{w.title}</span>
            </header>
            <div className={`p-4 sm:p-5 ${w.id === "run" ? "bg-[var(--d)] text-[var(--d-ink)]" : ""}`}>{body[w.id]}</div>
          </section>
        ))}

        <nav aria-label="Open a window" className="flex justify-center lg:absolute lg:bottom-4 lg:left-1/2 lg:z-[60] lg:-translate-x-1/2">
          <div className="flex gap-2 rounded-2xl border-[3px] border-[var(--ink)] bg-[var(--paper)]/90 p-2 backdrop-blur">
            {dock.map((d) => {
              const open = wins.find((w) => w.id === d.id)?.open;
              return (
                <button key={d.id} type="button" onClick={() => show(d.id)} title={d.label}
                  className="relative grid size-12 cursor-pointer place-items-center rounded-xl border-2 border-[var(--ink)] bg-[var(--a)] text-xl font-black text-[var(--a-ink)] transition hover:-translate-y-2 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] sm:size-14">
                  <span aria-hidden>{d.glyph}</span>
                  <span className="sr-only">Open {d.label}</span>
                  {open && <span className="absolute -bottom-1.5 size-1.5 rounded-full bg-[var(--ink)]" />}
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}

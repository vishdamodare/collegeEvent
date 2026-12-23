"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const BEST_KEY = "ce_offline_runner_hi";

interface Obstacle {
  x: number;
  w: number;
  h: number;
  kind: "cone" | "gate";
}

/**
 * Minimalist ink-on-paper HTML5 Canvas runner printed directly onto the offline
 * CollegeEvent ticket stub. Controlled by Space / ArrowUp or tap.
 */
export function TicketRunnerCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<"idle" | "running" | "over">("idle");
  const [score, setScore] = useState(0);
  const [hi, setHi] = useState(() => {
    if (typeof window === "undefined") return 0;
    try {
      return Number(window.localStorage.getItem(BEST_KEY) || "0") || 0;
    } catch {
      return 0;
    }
  });

  const stateRef = useRef({
    phase: "idle" as "idle" | "running" | "over",
    playerY: 0,
    vy: 0,
    grounded: true,
    speed: 4.8,
    distance: 0,
    obstacles: [] as Obstacle[],
    spawnCooldown: 45,
    hiScore: hi,
    frame: 0,
  });

  useEffect(() => {
    stateRef.current.hiScore = hi;
  }, [hi]);

  const triggerJump = useCallback(() => {
    const s = stateRef.current;
    if (s.phase === "idle" || s.phase === "over") {
      s.phase = "running";
      s.playerY = 0;
      s.vy = 10.6;
      s.grounded = false;
      s.speed = 4.8;
      s.distance = 0;
      s.obstacles = [{ x: 430, w: 16, h: 24, kind: "cone" }];
      s.spawnCooldown = 70;
      setScore(0);
      setPhase("running");
      return;
    }
    if (s.grounded) {
      s.vy = 10.6;
      s.grounded = false;
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        triggerJump();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [triggerJump]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 400;
    const H = 122;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const GROUND_Y = 98;
    const PLAYER_X = 46;
    const PLAYER_W = 18;
    const PLAYER_H = 24;

    let rafId = 0;

    const drawRunner = (yBottom: number, stride: number, running: boolean) => {
      const top = yBottom - PLAYER_H;
      // Stylized geometric ticket-pass mascot / runner silhouette in #0A1024 ink
      ctx.fillStyle = "#0A1024";
      // Head badge
      ctx.beginPath();
      ctx.roundRect(PLAYER_X + 3, top, 12, 10, 3);
      ctx.fill();
      // Suit-red headband / accent
      ctx.fillStyle = "#DC2229";
      ctx.fillRect(PLAYER_X + 3, top + 2, 12, 2.5);
      // Body torso
      ctx.fillStyle = "#0A1024";
      ctx.beginPath();
      ctx.roundRect(PLAYER_X + 1, top + 11, 14, 8, 2);
      ctx.fill();
      // Animated legs
      const legOffset = running ? (stride % 16 < 8 ? 3 : -3) : 0;
      ctx.fillRect(PLAYER_X + 3, top + 19, 3.5, 5 + (legOffset > 0 ? 0 : -2));
      ctx.fillRect(PLAYER_X + 10, top + 19, 3.5, 5 + (legOffset < 0 ? 0 : -2));
    };

    const tick = () => {
      const s = stateRef.current;
      s.frame++;

      if (s.phase === "running") {
        s.distance += 0.22;
        const pts = Math.floor(s.distance);
        setScore(pts);
        s.speed = Math.min(8.8, 4.8 + pts * 0.012);

        // Physics
        if (!s.grounded) {
          s.playerY += s.vy;
          s.vy -= 0.68;
          if (s.playerY <= 0) {
            s.playerY = 0;
            s.vy = 0;
            s.grounded = true;
          }
        }

        // Obstacles
        s.spawnCooldown--;
        if (s.spawnCooldown <= 0) {
          const isGate = Math.random() > 0.55;
          s.obstacles.push({
            x: W + 20,
            w: isGate ? 20 : 14,
            h: isGate ? 28 : 20,
            kind: isGate ? "gate" : "cone",
          });
          s.spawnCooldown = 48 + Math.floor(Math.random() * 44);
        }

        for (const ob of s.obstacles) {
          ob.x -= s.speed;
        }
        s.obstacles = s.obstacles.filter((ob) => ob.x + ob.w > -20);

        // Collision (forgiving inner hitbox)
        const pLeft = PLAYER_X + 4;
        const pRight = PLAYER_X + PLAYER_W - 4;
        const pBottom = GROUND_Y - s.playerY;
        const pTop = pBottom - PLAYER_H + 3;

        for (const ob of s.obstacles) {
          const oLeft = ob.x + 2;
          const oRight = ob.x + ob.w - 2;
          const oTop = GROUND_Y - ob.h + 2;
          if (pRight > oLeft && pLeft < oRight && pBottom > oTop && pTop < GROUND_Y) {
            s.phase = "over";
            setPhase("over");
            if (pts > s.hiScore) {
              s.hiScore = pts;
              setHi(pts);
              try {
                window.localStorage.setItem(BEST_KEY, String(pts));
              } catch {
                // ignore
              }
            }
            break;
          }
        }
      }

      // Draw frame
      ctx.clearRect(0, 0, W, H);

      // Subtle dashed baseline track
      ctx.strokeStyle = "rgba(10, 16, 36, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(12, GROUND_Y);
      ctx.lineTo(W - 12, GROUND_Y);
      ctx.stroke();

      // Scrolling track tick marks
      const dashOffset = s.phase === "running" ? (s.frame * s.speed) % 28 : (s.frame * 0.6) % 28;
      ctx.fillStyle = "rgba(10, 16, 36, 0.16)";
      for (let x = W - 16 - dashOffset; x > 14; x -= 28) {
        ctx.fillRect(x, GROUND_Y + 5, 6, 1.5);
      }

      // Subtle horizon clouds / stage trusses in ink
      const cloudOffset = s.phase === "running" ? (s.frame * 0.7) % (W + 80) : 60;
      ctx.fillStyle = "rgba(10, 16, 36, 0.08)";
      ctx.fillRect(W - cloudOffset, 24, 34, 4);
      ctx.fillRect(W - ((cloudOffset + 190) % (W + 80)), 38, 22, 3);

      // Draw obstacles
      for (const ob of s.obstacles) {
        const y = GROUND_Y - ob.h;
        if (ob.kind === "cone") {
          ctx.fillStyle = "#DC2229";
          ctx.beginPath();
          ctx.moveTo(ob.x + ob.w / 2, y);
          ctx.lineTo(ob.x + ob.w, GROUND_Y);
          ctx.lineTo(ob.x, GROUND_Y);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#F3F5FB";
          ctx.fillRect(ob.x + 4, y + ob.h * 0.5, ob.w - 8, 2.5);
        } else {
          // Stage barrier
          ctx.fillStyle = "#0A1024";
          ctx.fillRect(ob.x, y, 3, ob.h);
          ctx.fillRect(ob.x + ob.w - 3, y, 3, ob.h);
          ctx.fillStyle = "#DC2229";
          ctx.fillRect(ob.x, y + 3, ob.w, 6);
          ctx.fillStyle = "#FFC933";
          ctx.fillRect(ob.x + 4, y + 3, 4, 6);
          ctx.fillRect(ob.x + 12, y + 3, 4, 6);
        }
      }

      drawRunner(GROUND_Y - s.playerY, s.frame, s.phase === "running");

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="rounded-2xl border border-[#0A1024]/12 bg-[#E9EDF8] p-3 text-left">
      <div className="flex items-center justify-between gap-2 mb-1.5 px-1">
        <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-[var(--color-ticket-muted)]">
          STAGE RUNNER · {phase === "idle" ? "TAP OR SPACE" : phase === "over" ? "TAP TO RETRY" : "JUMP BARRIERS"}
        </span>
        <span className="font-mono text-[11px] font-bold text-[#0A1024] tabular-nums">
          HI {String(hi).padStart(4, "0")} &nbsp;{String(score).padStart(4, "0")}
        </span>
      </div>

      <button
        type="button"
        onClick={triggerJump}
        aria-label="Play Stage Runner mini-game: tap or press Space to jump"
        className="relative block w-full overflow-hidden rounded-xl bg-[#F6F8FD] border border-[#0A1024]/10 cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-[#DC2229]"
      >
        <canvas ref={canvasRef} className="block w-full h-[112px]" />
      </button>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { RefreshCw } from "lucide-react";
import { TicketRunnerCanvas } from "@/components/shared/TicketRunnerCanvas";

interface OfflineSceneAnimationProps {
  onRecovered?: () => void;
  onDismiss?: () => void;
}

/**
 * Tactile CollegeEvent disconnected ticket-stub screen with live auto-reconnect marquee
 * and an ink-on-paper HTML5 canvas Stage Runner so users stay until Wi-Fi returns.
 */
export function OfflineSceneAnimation({
  onRecovered,
  onDismiss,
}: OfflineSceneAnimationProps) {
  const [countdown, setCountdown] = useState(5);
  const [checking, setChecking] = useState(false);
  const [stillOffline, setStillOffline] = useState(false);
  const checkingRef = useRef(false);

  const checkConnection = useCallback(
    async (manual = false) => {
      if (checkingRef.current) return;
      checkingRef.current = true;
      setChecking(true);
      try {
        const res = await fetch(`/?ping=${Date.now()}`, {
          method: "HEAD",
          cache: "no-store",
        });
        if (res.ok) {
          onRecovered?.();
          return;
        }
      } catch {
        // still offline
      } finally {
        checkingRef.current = false;
        setChecking(false);
        setCountdown(5);
      }
      if (manual) setStillOffline(true);
    },
    [onRecovered]
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          void checkConnection(false);
          return 5;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [checkConnection]);

  return (
    <div className="ce-ticket-enter w-full max-w-[440px] mx-auto text-left select-none">
      {/* Main paper pass */}
      <div className="rounded-[24px] bg-[var(--color-ticket)] text-[var(--color-ticket-ink)] border border-[var(--color-border-bright)] overflow-hidden shadow-[0_24px_56px_-22px_rgba(0,0,0,0.48)]">
        {/* Top strip */}
        <div className="px-5 pt-3.5 pb-2.5 flex items-center justify-between gap-2 border-b border-[#0A1024]/10">
          <div className="flex items-center gap-2">
            <Image src="/logo-mark.png" alt="" width={20} height={20} className="w-5 h-5" />
            <span className="font-anton text-[14px] tracking-tight">CollegeEvent</span>
          </div>

          {/* Minimalist 4-bar signal strength animation */}
          <div className="flex items-center gap-2">
            <div className="flex items-end gap-[2.5px] h-3.5" aria-hidden>
              {[5, 8, 11, 14].map((h, i) => (
                <span
                  key={i}
                  className="ce-signal-bar w-[2.5px] rounded-full bg-[#DC2229]"
                  style={{ height: h, animationDelay: `${i * 150}ms` }}
                />
              ))}
            </div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#DC2229]">
              OFFLINE
            </span>
          </div>
        </div>

        {/* Departure-board style live reconnect ticker */}
        <div className="bg-[#0A1024] text-[#F3F5FB] py-1.5 overflow-hidden border-b border-[#0A1024]/15">
          <div className="ce-ticker flex w-max font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em]">
            <span className="px-4">
              SIGNAL LOST • AUTO-CHECKING CONNECTION EVERY 5S • RECONNECT WI-FI OR DATA • WE WILL RESUME AUTOMATICALLY •
            </span>
            <span className="px-4" aria-hidden>
              SIGNAL LOST • AUTO-CHECKING CONNECTION EVERY 5S • RECONNECT WI-FI OR DATA • WE WILL RESUME AUTOMATICALLY •
            </span>
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="font-anton text-[24px] sm:text-[27px] font-bold leading-[1.1] tracking-tight text-[#0A1024]">
                Your internet is off.
              </h1>
              <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--color-ticket-muted)]">
                {stillOffline
                  ? "Still unreachable. Keep this tab open — we'll reload automatically once your connection returns."
                  : "Stay right here while your signal reconnects. We check automatically every 5 seconds."}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void checkConnection(true)}
              disabled={checking}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#DC2229] px-4 py-2.5 text-[13px] font-bold text-white transition hover:brightness-95 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checking ? "animate-spin" : ""}`} />
              {checking ? "Checking…" : `Check again (${countdown}s)`}
            </button>

            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                className="inline-flex items-center justify-center rounded-xl border border-[#0A1024]/18 bg-white px-4 py-2.5 text-[13px] font-semibold text-[#0A1024] transition hover:bg-[#E8ECF7] cursor-pointer"
              >
                Keep viewing page
              </button>
            )}
          </div>

          {/* Perforated tear line with side punch cutouts */}
          <div className="relative my-4 h-0" aria-hidden>
            <div className="border-t-2 border-dashed border-[#0A1024]/15" />
            <span className="absolute -left-[30px] -top-2.5 w-5 h-5 rounded-full bg-[var(--color-background)]" />
            <span className="absolute -right-[30px] -top-2.5 w-5 h-5 rounded-full bg-[var(--color-background)]" />
          </div>

          {/* Ink-on-paper HTML5 canvas runner built onto the ticket stub */}
          <TicketRunnerCanvas />
        </div>
      </div>
    </div>
  );
}

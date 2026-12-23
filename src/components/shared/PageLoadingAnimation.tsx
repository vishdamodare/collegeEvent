"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

export type LoadingPanelVariant = "student" | "superadmin" | "organizer";

const PANEL_CONFIG: Record<
  LoadingPanelVariant,
  {
    defaultLabel: string;
    brandSuffix?: string;
    badge: string;
    dotClass: string;
    stampLabel: string;
    stampClass: string;
    beamClass: string;
    footerTitle: string;
    footerSub: string;
    steps: readonly { code: string; caption: string }[];
  }
> = {
  student: {
    defaultLabel: "Loading CollegeEvent",
    badge: "Loading",
    dotClass: "bg-[var(--color-marigold)]",
    stampLabel: "PASS",
    stampClass: "bg-[var(--color-marigold)] text-[#0A1024]",
    beamClass: "bg-[#E62935] shadow-[0_0_8px_#E62935]",
    footerTitle: "Admitting entry",
    footerSub: "Fetching live event lineup…",
    steps: [
      { code: "01", caption: "Checking live campus schedules" },
      { code: "02", caption: "Syncing seats & registration details" },
      { code: "03", caption: "Preparing your pass view" },
    ],
  },
  superadmin: {
    defaultLabel: "Loading Platform Admin",
    brandSuffix: "Platform admin",
    badge: "Control",
    dotClass: "bg-emerald-400",
    stampLabel: "CTRL",
    stampClass: "bg-[#FF4B50] text-white",
    beamClass: "bg-[#FF4B50] shadow-[0_0_8px_#FF4B50]",
    footerTitle: "Verifying platform state",
    footerSub: "Syncing organizers, events & live telemetry…",
    steps: [
      { code: "01", caption: "Syncing campuses & organizers" },
      { code: "02", caption: "Loading live user telemetry & events" },
      { code: "03", caption: "Preparing platform controls" },
    ],
  },
  organizer: {
    defaultLabel: "Loading Organizer Desk",
    brandSuffix: "Organizer desk",
    badge: "Organizer",
    dotClass: "bg-emerald-400",
    stampLabel: "HOST",
    stampClass: "bg-[#E62935] text-white",
    beamClass: "bg-[#E62935] shadow-[0_0_8px_#E62935]",
    footerTitle: "Opening organizer workspace",
    footerSub: "Fetching your events, seats & check-ins…",
    steps: [
      { code: "01", caption: "Loading your college fests & seats" },
      { code: "02", caption: "Syncing registrations & check-ins" },
      { code: "03", caption: "Preparing organizer workspace" },
    ],
  },
};

interface PageLoadingAnimationProps {
  label?: string;
  compact?: boolean;
  variant?: LoadingPanelVariant;
}

/**
 * Tactile CollegeEvent ticket-stub loader tailored by active workspace
 * (`student`, `superadmin`, or `organizer`) so every panel shows matching copy,
 * badges, and surfaces while preserving the shared ticket geometry.
 */
export function PageLoadingAnimation({
  label,
  compact = false,
  variant = "student",
}: PageLoadingAnimationProps) {
  const [step, setStep] = useState(0);
  const config = PANEL_CONFIG[variant];
  const heading = label ?? config.defaultLabel;

  useEffect(() => {
    const id = window.setInterval(() => {
      setStep((s) => (s + 1) % config.steps.length);
    }, 1800);
    return () => window.clearInterval(id);
  }, [config.steps.length]);

  const current = config.steps[step];

  const surfaceClass =
    variant === "superadmin"
      ? compact
        ? "bg-sa-bg text-sa-fg"
        : "bg-[#0a0a0a] text-white"
      : variant === "organizer"
        ? compact
          ? "bg-[var(--desk)] text-[var(--ink)]"
          : "bg-background text-text-main"
        : "bg-background text-text-main";

  const notchBg =
    variant === "superadmin"
      ? "var(--sa-bg, #0a0a0a)"
      : variant === "organizer"
        ? "var(--desk, var(--color-background))"
        : "var(--color-background)";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={heading}
      className={`${
        compact ? "min-h-[60vh] py-12" : "min-h-screen py-16"
      } relative flex flex-col items-center justify-center px-4 select-none ${surfaceClass}`}
    >
      <div className="ce-ticket-enter w-full max-w-[390px]">
        {/* Crisp physical paper ticket stub matching HeroSection */}
        <div className="rounded-[24px] bg-[var(--color-ticket)] text-[var(--color-ticket-ink)] border border-[var(--color-border-bright)] overflow-hidden shadow-[0_24px_56px_-22px_rgba(0,0,0,0.48)]">
          {/* Header strip */}
          <div className="px-5 pt-3.5 pb-2.5 flex items-center justify-between gap-2 border-b border-[#0A1024]/10">
            <div className="flex items-center gap-2 min-w-0">
              <Image src="/logo-mark.png" alt="" width={20} height={20} className="w-5 h-5 shrink-0" priority />
              <span className="font-anton text-[14px] tracking-tight truncate">
                CollegeEvent
                {config.brandSuffix && (
                  <span className="font-sans font-semibold text-[11px] text-[#5A6382] ml-1.5">
                    · {config.brandSuffix}
                  </span>
                )}
              </span>
            </div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--color-ticket-muted)] tabular-nums shrink-0">
              STAGE · {current.code}/03
            </span>
          </div>

          <div className="p-4">
            {/* Editorial banner frame with subtle paper ink sheen */}
            <div className="relative h-[92px] rounded-2xl overflow-hidden bg-[#E3E7F3] border border-[#0A1024]/8 p-4 flex flex-col justify-between">
              <div
                aria-hidden
                className="ce-ink-sheen pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/55 to-transparent"
              />
              <div className="relative flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0A1024] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  <span className={`h-1.5 w-1.5 rounded-full animate-pulse ${config.dotClass}`} />
                  {config.badge}
                </span>
                <div className="h-2.5 w-16 rounded-full bg-[#0A1024]/10" />
              </div>
              <div className="relative">
                <p className="font-anton text-[19px] font-bold leading-tight tracking-tight text-[#0A1024] truncate">
                  {heading}
                </p>
              </div>
            </div>

            {/* Stamp block + structured ticket placeholder lines */}
            <div className="mt-3.5 flex gap-3 items-center">
              <div className={`shrink-0 w-[48px] rounded-xl py-1.5 text-center leading-none shadow-xs ${config.stampClass}`}>
                <div className="text-[9.5px] font-bold uppercase tracking-wider">{config.stampLabel}</div>
                <div className="mt-0.5 font-anton text-[20px] tabular-nums">{current.code}</div>
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-[13.5px] font-semibold text-[#0A1024] truncate">
                  {current.caption}
                </p>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-24 rounded-full bg-[#0A1024]/12" />
                  <div className="h-2 w-12 rounded-full bg-[#0A1024]/8" />
                </div>
              </div>
            </div>

            {/* Real perforated tear line with panel-matched background cutouts */}
            <div className="relative my-4 h-0" aria-hidden>
              <div className="border-t-2 border-dashed border-[#0A1024]/15" />
              <span className="absolute -left-[26px] -top-2.5 w-5 h-5 rounded-full" style={{ backgroundColor: notchBg }} />
              <span className="absolute -right-[26px] -top-2.5 w-5 h-5 rounded-full" style={{ backgroundColor: notchBg }} />
            </div>

            {/* Gate QR vector scanner + crisp progress bar */}
            <div className="flex items-center gap-3.5">
              <div className="relative w-[72px] h-[72px] rounded-xl bg-white p-1.5 border border-[#0A1024]/12 shrink-0 overflow-hidden">
                <svg viewBox="0 0 36 36" className="w-full h-full text-[#0A1024]" aria-hidden>
                  <rect x="2" y="2" width="10" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="2.4" />
                  <rect x="5" y="5" width="4" height="4" rx="0.8" fill="currentColor" />
                  <rect x="24" y="2" width="10" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="2.4" />
                  <rect x="27" y="5" width="4" height="4" rx="0.8" fill="currentColor" />
                  <rect x="2" y="24" width="10" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="2.4" />
                  <rect x="5" y="27" width="4" height="4" rx="0.8" fill="currentColor" />
                  <rect x="16" y="4" width="4" height="4" rx="0.8" fill="currentColor" />
                  <rect x="16" y="12" width="4" height="4" rx="0.8" fill="currentColor" />
                  <rect x="14" y="18" width="8" height="4" rx="0.8" fill="currentColor" />
                  <rect x="26" y="18" width="6" height="4" rx="0.8" fill="currentColor" />
                  <rect x="18" y="26" width="6" height="6" rx="1" fill="currentColor" />
                  <rect x="28" y="28" width="4" height="4" rx="0.8" fill="currentColor" />
                </svg>
                {/* Smooth horizontal gate-scanner laser */}
                <span
                  aria-hidden
                  className={`ce-qr-sweep absolute inset-x-1 top-0 h-[2px] ${config.beamClass}`}
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] font-bold text-[#0A1024]">{config.footerTitle}</div>
                <p className="text-[11.5px] text-[var(--color-ticket-muted)] mt-0.5">
                  {config.footerSub}
                </p>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#0A1024]/10">
                  <div className={`ce-ink-sheen h-full w-1/2 rounded-full ${config.beamClass.split(" ")[0]}`} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

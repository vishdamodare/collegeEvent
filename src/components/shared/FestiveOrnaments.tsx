"use client";

import { CHRISTMAS_THEME_ENABLED } from "@/lib/seasonal-theme";
import { CandyCane } from "@/components/shared/ChristmasIcons";

/**
 * Minimalist editorial hanging Christmas ornaments, pine-sprig silhouette,
 * warm fairy lights & North Star sparkles for the Hero section.
 * Purely decorative (pointer-events-none, aria-hidden) with subtle sway
 * that respects prefers-reduced-motion.
 */
export function FestiveOrnaments() {
  if (!CHRISTMAS_THEME_ENABLED) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-[280px] sm:h-[340px] overflow-hidden select-none z-[0]"
    >
      {/* Subtle ambient red, evergreen, and champagne-gold lighting */}
      <div className="xmas-hero-lighting absolute inset-0" />
      <div className="xmas-hero-ambient absolute inset-0" />

      {/* Delicate scalloped warm-gold fairy garland along the top edge */}
      <div className="absolute top-[60px] sm:top-[68px] inset-x-0 h-[24px] opacity-80">
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <filter id="xmas-hero-bulb-glow" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <pattern id="xmas-hero-garland" x="0" y="0" width="160" height="24" patternUnits="userSpaceOnUse">
              <path
                d="M 0 0 Q 40 11 80 0 Q 120 11 160 0"
                fill="none"
                stroke="rgba(214, 184, 117, 0.34)"
                strokeWidth="1"
              />
              <g className="xmas-bulb" style={{ animationDelay: "0s" }}>
                <circle cx="40" cy="7.5" r="2.1" fill="#D6B875" filter="url(#xmas-hero-bulb-glow)" />
              </g>
              <g className="xmas-bulb" style={{ animationDelay: "1.4s" }}>
                <circle cx="120" cy="7.5" r="1.9" fill="#E62935" fillOpacity="0.82" filter="url(#xmas-hero-bulb-glow)" />
              </g>
            </pattern>
          </defs>
          <rect width="100%" height="24" fill="url(#xmas-hero-garland)" />
        </svg>
      </div>

      {/* Left evergreen sprig + hanging crimson bauble (desktop & tablet) */}
      <svg
        viewBox="0 0 110 190"
        className="hidden sm:block absolute top-[54px] left-[2%] lg:left-[1.5%] w-[68px] lg:w-[82px] h-auto xmas-sway opacity-90"
        style={{ animationDelay: "0s" }}
      >
        {/* Subtle evergreen pine needles */}
        <path
          d="M12 6 C26 14, 38 18, 52 14 M22 10 L18 22 M32 13 L29 25 M42 15 L41 26"
          stroke="#246347"
          strokeOpacity="0.65"
          strokeWidth="1.6"
          strokeLinecap="round"
          fill="none"
        />
        <line x1="48" y1="14" x2="48" y2="84" stroke="#D6B875" strokeOpacity="0.5" strokeWidth="1.15" />
        {/* North Star accent */}
        <path
          d="M48 44l2.3 6 6 2.3-6 2.3-2.3 6-2.3-6-6-2.3 6-2.3Z"
          fill="#D6B875"
          className="xmas-star-twinkle"
        />
        {/* Cap */}
        <rect x="41" y="82" width="14" height="7" rx="2" fill="#C6A45C" />
        {/* Faceted crimson bauble */}
        <circle cx="48" cy="114" r="25" fill="url(#xmas-bauble-red)" stroke="#D6B875" strokeOpacity="0.5" strokeWidth="1.2" />
        <path d="M34 102c4-6 12-9 19-7" stroke="#FFFFFF" strokeOpacity="0.42" strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M27 114h42" stroke="#FDE68A" strokeOpacity="0.3" strokeWidth="1" strokeDasharray="3 3" />
        <defs>
          <radialGradient id="xmas-bauble-red" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FF5A67" />
            <stop offset="55%" stopColor="#E62935" />
            <stop offset="100%" stopColor="#7F1D1D" />
          </radialGradient>
        </defs>
      </svg>

      {/* Subtle floating candy cane accent (desktop left lower corner, clear of text) */}
      <CandyCane className="hidden lg:block absolute bottom-6 left-[3%] w-7 h-10 -rotate-12 opacity-75 xmas-sway" />

      {/* Top-right hanging ornament pair */}
      <svg
        viewBox="0 0 140 200"
        className="absolute top-[52px] right-1 sm:right-[3%] w-[84px] sm:w-[116px] h-auto opacity-80 sm:opacity-95"
      >
        {/* Gold star medallion */}
        <g className="xmas-sway" style={{ animationDelay: "0.8s", transformOrigin: "36px 0px" }}>
          <line x1="36" y1="0" x2="36" y2="56" stroke="#D6B875" strokeOpacity="0.5" strokeWidth="1.1" />
          <circle cx="36" cy="76" r="18" fill="url(#xmas-bauble-gold)" stroke="#D6B875" strokeOpacity="0.65" strokeWidth="1.2" />
          <path d="M36 65l2.8 7.2 7.2 2.8-7.2 2.8-2.8 7.2-2.8-7.2-7.2-2.8 7.2-2.8Z" fill="#FFFFFF" fillOpacity="0.9" />
        </g>

        {/* Taller crimson bauble */}
        <g className="xmas-sway" style={{ animationDelay: "1.6s", transformOrigin: "98px 0px" }}>
          <line x1="98" y1="0" x2="98" y2="88" stroke="#D6B875" strokeOpacity="0.5" strokeWidth="1.1" />
          <rect x="92" y="86" width="12" height="6" rx="2" fill="#C6A45C" />
          <circle cx="98" cy="114" r="22" fill="url(#xmas-bauble-red-2)" stroke="#D6B875" strokeOpacity="0.45" strokeWidth="1.2" />
          <path d="M86 104c3-5 10-7 16-5" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </g>

        <defs>
          <radialGradient id="xmas-bauble-gold" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FEF3C7" />
            <stop offset="55%" stopColor="#D6B875" />
            <stop offset="100%" stopColor="#9A7832" />
          </radialGradient>
          <radialGradient id="xmas-bauble-red-2" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FF5A67" />
            <stop offset="55%" stopColor="#E62935" />
            <stop offset="100%" stopColor="#7F1D1D" />
          </radialGradient>
        </defs>
      </svg>
    </div>
  );
}

/**
 * Subtle editorial North Star & evergreen sprig accent for section headings.
 */
export function SectionFestiveMark({ className = "" }: { className?: string }) {
  if (!CHRISTMAS_THEME_ENABLED) return null;

  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center gap-1 align-middle ml-2 ${className}`}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="xmas-star-twinkle">
        <path
          d="M8 1L9.6 6.4L15 8L9.6 9.6L8 15L6.4 9.6L1 8L6.4 6.4L8 1Z"
          fill="#D6B875"
        />
      </svg>
    </span>
  );
}

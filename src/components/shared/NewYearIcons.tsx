"use client";

import { useId } from "react";
import { NEW_YEAR_THEME_ENABLED } from "@/lib/seasonal-theme";

/**
 * Delicate draped champagne & starlight fairy-bulb strand below the navbar
 * (matching the editorial finesse of the previous seasonal lights).
 */
export function NewYearRibbon({ className = "" }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  if (!NEW_YEAR_THEME_ENABLED) return null;

  const glowId = `ny-nav-glow-${uid}`;
  const patternId = `ny-nav-lights-${uid}`;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none w-full overflow-hidden select-none ${className}`}
    >
      <svg className="w-full h-[18px] block" preserveAspectRatio="none">
        <defs>
          <filter id={glowId} x="-150%" y="-150%" width="400%" height="400%">
            <feGaussianBlur stdDeviation="1.9" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <pattern id={patternId} x="0" y="0" width="168" height="18" patternUnits="userSpaceOnUse">
            <path
              d="M0 1 Q 42 10 84 1 T 168 1"
              fill="none"
              stroke="#E5C158"
              strokeOpacity="0.24"
              strokeWidth="0.9"
            />
            <g className="ny-bulb" style={{ animationDelay: "0s" }}>
              <circle cx="28" cy="5.2" r="1.8" fill="#E5C158" filter={`url(#${glowId})`} />
            </g>
            <g className="ny-bulb" style={{ animationDelay: "0.9s" }}>
              <circle cx="70" cy="4.2" r="1.6" fill="#F8FAFC" fillOpacity="0.88" filter={`url(#${glowId})`} />
            </g>
            <g className="ny-bulb" style={{ animationDelay: "1.8s" }}>
              <circle cx="112" cy="5.2" r="1.8" fill="#A78BFA" fillOpacity="0.85" filter={`url(#${glowId})`} />
            </g>
            <g className="ny-bulb" style={{ animationDelay: "2.6s" }}>
              <circle cx="152" cy="3.2" r="1.6" fill="#E5C158" filter={`url(#${glowId})`} />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="18" fill={`url(#${patternId})`} />
      </svg>
    </div>
  );
}

/**
 * Minimalist 4-point champagne-gold star burst badge for brand marks.
 */
export function NewYearSparkBadge({ className = "w-4 h-4" }: { className?: string }) {
  if (!NEW_YEAR_THEME_ENABLED) return null;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={`pointer-events-none ny-star-twinkle ${className}`}
    >
      <path
        d="M12 2L14.3 9.7L22 12L14.3 14.3L12 22L9.7 14.3L2 12L9.7 9.7L12 2Z"
        fill="#E5C158"
      />
      <circle cx="19" cy="5" r="1.4" fill="#A78BFA" />
    </svg>
  );
}

/**
 * Minimalist geometric fireworks crest SVG for the footer & CTA.
 */
export function NewYearFirework({ className = "w-11 h-11" }: { className?: string }) {
  if (!NEW_YEAR_THEME_ENABLED) return null;
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" fill="none" className={className}>
      <circle cx="24" cy="24" r="18" stroke="#E5C158" strokeOpacity="0.28" strokeWidth="1" strokeDasharray="3 4" />
      <circle cx="24" cy="24" r="3.4" fill="#E5C158" />
      <path
        d="M24 6V14M24 34V42M6 24H14M34 24H42M11.3 11.3L16.9 16.9M31.1 31.1L36.7 36.7M36.7 11.3L31.1 16.9M16.9 31.1L11.3 36.7"
        stroke="#E5C158"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="24" cy="5" r="1.8" fill="#A78BFA" />
      <circle cx="43" cy="24" r="1.8" fill="#A78BFA" />
      <circle cx="24" cy="43" r="1.8" fill="#F3DF9B" />
      <circle cx="5" cy="24" r="1.8" fill="#F3DF9B" />
    </svg>
  );
}

/**
 * Subtle golden starlight footer backdrop.
 */
export function NewYearFooterDecoration() {
  if (!NEW_YEAR_THEME_ENABLED) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-44 overflow-hidden opacity-75"
    >
      <div className="absolute -bottom-16 left-1/2 -translate-x-1/2 w-[760px] h-[180px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(229,193,88,0.12),transparent_70%)]" />
    </div>
  );
}

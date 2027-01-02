"use client";

import { useId } from "react";
import { CHRISTMAS_THEME_ENABLED } from "@/lib/seasonal-theme";

/**
 * Cute minimalist Santa hat SVG for logos, headline initials, and card thumbnails.
 */
export function SantaHat({ className = "w-6 h-6" }: { className?: string }) {
  if (!CHRISTMAS_THEME_ENABLED) return null;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 32"
      fill="none"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Red cap */}
      <path
        d="M6 21C7 10 16 3 26 5C31 6 34 10 35 14C31 12 27 14 25 18L6 21Z"
        fill="#E62935"
      />
      <path
        d="M11 19C12 12 18 7 25 7C27 7 29 7.8 30.5 9"
        stroke="#FF6B74"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />
      {/* Fluffy white brim */}
      <rect x="3" y="19" width="25" height="7" rx="3.5" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.8" />
      {/* White pom-pom */}
      <circle cx="35" cy="14.5" r="4" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.8" />
    </svg>
  );
}

/**
 * Hanging Christmas string lights draped cleanly below the navbar.
 * Purely decorative, non-blocking, and respects prefers-reduced-motion.
 */
export function ChristmasLights({ className = "" }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  if (!CHRISTMAS_THEME_ENABLED) return null;

  const glowId = `xmas-nav-glow-${uid}`;
  const patternId = `xmas-nav-lights-${uid}`;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none w-full overflow-hidden h-[22px] sm:h-[26px] ${className}`}
    >
      <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id={glowId} x="-120%" y="-120%" width="340%" height="340%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <pattern id={patternId} x="0" y="0" width="180" height="26" patternUnits="userSpaceOnUse">
            {/* Delicate festive wire */}
            <path
              d="M 0 2 Q 45 14 90 2 Q 135 14 180 2"
              fill="none"
              className="stroke-[#D6B875]/40 [[data-theme=light]_&]:stroke-[#94A3B8]/55"
              strokeWidth="1.1"
            />
            {/* Warm gold bulb */}
            <g className="xmas-bulb" style={{ animationDelay: "0s" }}>
              <rect x="28.5" y="6.5" width="3" height="2.5" rx="0.8" fill="#94A3B8" />
              <circle cx="30" cy="11.2" r="2.6" fill="#FBBF24" filter={`url(#${glowId})`} />
            </g>
            {/* Crimson red bulb */}
            <g className="xmas-bulb" style={{ animationDelay: "0.9s" }}>
              <rect x="60.5" y="6.5" width="3" height="2.5" rx="0.8" fill="#94A3B8" />
              <circle cx="62" cy="11.2" r="2.6" fill="#E62935" filter={`url(#${glowId})`} />
            </g>
            {/* Soft warm-white bulb */}
            <g className="xmas-bulb" style={{ animationDelay: "1.8s" }}>
              <rect x="118.5" y="6.5" width="3" height="2.5" rx="0.8" fill="#94A3B8" />
              <circle cx="120" cy="11.2" r="2.4" fill="#FEF3C7" filter={`url(#${glowId})`} />
            </g>
            {/* Evergreen/emerald accent bulb */}
            <g className="xmas-bulb" style={{ animationDelay: "2.5s" }}>
              <rect x="150.5" y="6.5" width="3" height="2.5" rx="0.8" fill="#94A3B8" />
              <circle cx="152" cy="11.2" r="2.4" fill="#34D399" filter={`url(#${glowId})`} />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="26" fill={`url(#${patternId})`} />
      </svg>
    </div>
  );
}

/**
 * Cute Snowman illustration peeking from the snowbank.
 */
export function SnowmanDecoration({ className = "" }: { className?: string }) {
  if (!CHRISTMAS_THEME_ENABLED) return null;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 110 120"
      className={`pointer-events-none select-none drop-shadow-[0_10px_22px_rgba(0,0,0,0.28)] ${className}`}
    >
      {/* Left twig arm */}
      <path d="M27 74 L10 60 M16 65 L13 55 M16 65 L7 64" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
      {/* Right twig arm */}
      <path d="M83 74 L98 60 M92 65 L96 56" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
      {/* Body */}
      <circle cx="55" cy="86" r="28" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.2" />
      {/* Head */}
      <circle cx="55" cy="48" r="20" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
      {/* Top hat */}
      <rect x="36" y="29" width="38" height="4.5" rx="2.2" fill="#171923" />
      <rect x="42" y="10" width="26" height="20" rx="3" fill="#171923" />
      <rect x="42" y="24.5" width="26" height="3.5" fill="#E62935" />
      {/* Eyes & coal smile */}
      <circle cx="48.5" cy="44" r="2.2" fill="#171923" />
      <circle cx="61.5" cy="44" r="2.2" fill="#171923" />
      <path d="M47 54 Q55 59 63 54" stroke="#171923" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      {/* Carrot nose */}
      <path d="M55 47 L67 50 L55 52 Z" fill="#F97316" />
      {/* Rosy cheeks */}
      <circle cx="43" cy="50" r="3" fill="#FDA4AF" fillOpacity="0.6" />
      <circle cx="67" cy="50" r="3" fill="#FDA4AF" fillOpacity="0.6" />
      {/* Red scarf */}
      <rect x="39" y="63" width="32" height="7" rx="3.5" fill="#E62935" />
      <path d="M60 68 L67 86 L58 88 L54 70 Z" fill="#C81E2A" />
      {/* Coal buttons */}
      <circle cx="55" cy="80" r="2.3" fill="#171923" />
      <circle cx="55" cy="91" r="2.3" fill="#171923" />
    </svg>
  );
}

/**
 * Soft snowbank drift along the bottom of the Hero section with a cute
 * snowman peeking up on the right (works in both dark and light modes).
 */
export function HeroSnowbank() {
  if (!CHRISTMAS_THEME_ENABLED) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none relative w-full overflow-visible mt-14 sm:mt-16 lg:mt-10"
    >
      <SnowmanDecoration className="absolute right-3 sm:right-10 lg:right-14 -top-[52px] sm:-top-[82px] w-[60px] sm:w-[90px] h-auto z-[2]" />

      {/* Layered snowbank wave */}
      <svg
        viewBox="0 0 1440 54"
        preserveAspectRatio="none"
        className="w-full h-[24px] sm:h-[40px] block"
      >
        <path
          d="M0,26 C240,48 480,6 760,28 C1020,48 1240,12 1440,26 L1440,54 L0,54 Z"
          className="fill-[#CBD5E1]/35 [[data-theme=light]_&]:fill-[#BAE6FD]/50"
        />
        <path
          d="M0,34 C320,14 620,48 960,28 C1180,16 1340,36 1440,30 L1440,54 L0,54 Z"
          className="fill-[#E2E8F0]/85 [[data-theme=light]_&]:fill-[#FFFFFF]"
        />
      </svg>
    </div>
  );
}

/**
 * Subtle snow cap along the top edge of cards or footer.
 */
export function SnowCap({ className = "" }: { className?: string }) {
  if (!CHRISTMAS_THEME_ENABLED) return null;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 400 14"
      preserveAspectRatio="none"
      className={`pointer-events-none select-none w-full h-[9px] block ${className}`}
    >
      <path
        d="M0,0 L400,0 L400,6 C360,12 325,3 285,8 C240,14 205,4 160,9 C115,13 75,3 35,8 C18,10 8,7 0,6 Z"
        className="fill-[#F1F5F9]/90 [[data-theme=light]_&]:fill-[#DBEAFE]/95"
      />
    </svg>
  );
}

/**
 * Cute minimalist Christmas Tree SVG for the footer.
 */
export function ChristmasTree({ className = "w-10 h-12" }: { className?: string }) {
  if (!CHRISTMAS_THEME_ENABLED) return null;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 58"
      fill="none"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Trunk */}
      <rect x="20" y="45" width="8" height="9" rx="1.5" fill="#78350F" />
      {/* Foliage tiers */}
      <path d="M24 16 L8 46 H40 Z" fill="#164B37" />
      <path d="M24 10 L11 34 H37 Z" fill="#1D6348" />
      <path d="M24 5 L14 22 H34 Z" fill="#247A59" />
      {/* Star */}
      <path
        d="M24 1 L25.6 5.2 L30 6.5 L25.6 7.8 L24 12 L22.4 7.8 L18 6.5 L22.4 5.2 Z"
        fill="#FBBF24"
      />
      {/* Ornaments */}
      <circle cx="20" cy="24" r="2.1" fill="#E62935" />
      <circle cx="29" cy="28" r="2.1" fill="#FDE68A" />
      <circle cx="17" cy="38" r="2.2" fill="#FDE68A" />
      <circle cx="26" cy="39" r="2.2" fill="#E62935" />
      <circle cx="32" cy="41" r="1.8" fill="#FFFFFF" fillOpacity="0.85" />
    </svg>
  );
}

/**
 * Festive Gift Box icon for CTAs.
 */
export function GiftBox({ className = "w-10 h-10" }: { className?: string }) {
  if (!CHRISTMAS_THEME_ENABLED) return null;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      fill="none"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Box base */}
      <rect x="8" y="20" width="32" height="22" rx="4" fill="#E62935" />
      {/* Lid */}
      <rect x="6" y="14" width="36" height="8" rx="2.5" fill="#FF4752" />
      {/* Gold ribbon vertical & horizontal */}
      <rect x="21" y="14" width="6" height="28" fill="#FDE68A" />
      <rect x="8" y="27" width="32" height="5" fill="#FDE68A" />
      {/* Bow */}
      <path d="M24 14 C18 6 11 9 15 14 Z" fill="#FBBF24" />
      <path d="M24 14 C30 6 37 9 33 14 Z" fill="#FBBF24" />
      <circle cx="24" cy="14" r="2.6" fill="#F59E0B" />
    </svg>
  );
}

/**
 * Small Candy Cane SVG for subtle floating festive accents.
 */
export function CandyCane({ className = "w-7 h-10" }: { className?: string }) {
  if (!CHRISTMAS_THEME_ENABLED) return null;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 48"
      fill="none"
      className={`pointer-events-none select-none ${className}`}
    >
      <path
        d="M21 42V15C21 9.5 16.5 6 12 6C7.5 6 4 9.5 4 14"
        stroke="#F8FAFC"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M21 42V15C21 9.5 16.5 6 12 6C7.5 6 4 9.5 4 14"
        stroke="#E62935"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray="4 6"
      />
    </svg>
  );
}

/**
 * Footer snow cap + ambient evergreen/crimson glow.
 */
export function ChristmasFooterDecoration() {
  if (!CHRISTMAS_THEME_ENABLED) return null;
  return (
    <>
      <SnowCap className="absolute top-0 inset-x-0 z-[2]" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#D6B875]/45 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_70%_at_50%_100%,rgba(22,75,55,0.12),transparent_70%),radial-gradient(40%_50%_at_15%_100%,rgba(230,41,53,0.06),transparent_70%)] [[data-theme=light]_&]:opacity-55"
      />
    </>
  );
}

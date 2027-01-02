"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  QrCode,
  Search,
  Snowflake,
} from "lucide-react";
import type { Event, StudentPassPreview } from "@/types";
import { HeroFestiveOrnaments } from "@/components/shared/FestiveOrnaments";
import { HeroSnowbank, SantaHat, SnowCap } from "@/components/shared/ChristmasIcons";
import { SearchAutocomplete } from "@/components/shared/SearchAutocomplete";
import { triggerFiveSecondDemo, useNewYearState } from "@/lib/use-new-year-state";

const TicketWelcome = dynamic(
  () => import("./TicketWelcome").then((m) => m.TicketWelcome),
  { ssr: false },
);

const subscribeNoop = () => () => {};
function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => {
      if (typeof window === "undefined") return subscribeNoop();
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

interface HeroSectionProps {
  events: Event[];
  campusCount: number;
  qr?: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  matchCount: number;
  studentContext?: {
    firstName: string;
    college: string | null;
    ticketCount: number;
    nextPass: StudentPassPreview | null;
  } | null;
  onOpenDetails: (eventId: string) => void;
  onOpenRegister: (eventId: string) => void;
}

function splitDate(date: string) {
  const [month = "", day = ""] = date.split(" ");
  return { month, day };
}

export function HeroSection({
  events,
  campusCount,
  searchQuery,
  onSearchChange,
  matchCount,
  studentContext,
  onOpenDetails,
  onOpenRegister,
}: HeroSectionProps) {
  const router = useRouter();
  const reduce = usePrefersReducedMotion();
  const { unlocked: isNewYear, countdown } = useNewYearState();

  const featured = events.slice(0, 5);
  const [slideIdx, setSlideIdx] = useState(0);
  const safeSlideIdx = featured.length > 0 ? slideIdx % featured.length : 0;
  const activeEvent = featured[safeSlideIdx] ?? events[0];

  const hasPass = !!studentContext?.nextPass;
  const [cardMode, setCardMode] = useState<"pass" | "featured">(hasPass ? "pass" : "featured");
  const [placeholderIdx, setPlaceholderIdx] = useState(0);

  const SEARCH_SUGGESTIONS = [
    'Search "Hackathons"',
    'Search "Tech Fests"',
    'Search "Cultural Fests"',
    'Search "Workshops"',
    'Search "IIT Delhi"',
  ];

  useEffect(() => {
    if (searchQuery.trim() || reduce) return;
    const id = setInterval(() => {
      setPlaceholderIdx((i) => (i + 1) % SEARCH_SUGGESTIONS.length);
    }, 2400);
    return () => clearInterval(id);
  }, [searchQuery, reduce, SEARCH_SUGGESTIONS.length]);
  const effectiveMode = hasPass ? cardMode : "featured";

  const scrollToFeed = () => {
    const el = document.getElementById("events");
    if (el) el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      scrollToFeed();
    }
  };

  const prevSlide = () => {
    if (featured.length <= 1) return;
    setSlideIdx((i) => (i - 1 + featured.length) % featured.length);
  };
  const nextSlide = () => {
    if (featured.length <= 1) return;
    setSlideIdx((i) => (i + 1) % featured.length);
  };

  return (
    <section id="home" className="relative z-[50] pt-[96px] sm:pt-[116px] pb-2 lg:pb-10 overflow-x-clip">
      <HeroFestiveOrnaments />
      <div className="relative z-[50] max-w-[1360px] mx-auto px-4 sm:px-10 grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-4 lg:gap-10 items-center">
        {/* LEFT: Clean Mobile Top & Desktop Command Center */}
        <div className="min-w-0">
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            {!isNewYear && countdown && (
              <button
                type="button"
                onClick={process.env.NODE_ENV === "development" ? triggerFiveSecondDemo : undefined}
                title={process.env.NODE_ENV === "development" ? "Click to preview 5s midnight transition" : undefined}
                className={`mb-2 inline-flex items-center gap-2 rounded-full border border-[#D6B875]/45 bg-[#D6B875]/12 px-3 py-1 text-[12px] font-bold text-[#D6B875] [[data-theme=light]_&]:text-[#9A6E1C] tabular-nums shadow-sm ${
                  process.env.NODE_ENV === "development" ? "cursor-pointer hover:brightness-110" : "cursor-default"
                }`}
              >
                <Snowflake className="w-3.5 h-3.5 shrink-0" aria-hidden />
                <span>New Year 2027 in {countdown}</span>
              </button>
            )}
            {studentContext ? (
              <Link
                href={studentContext.ticketCount > 0 ? "/dashboard/tickets" : "/dashboard"}
                className="mb-2.5 inline-flex max-w-full items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-1 text-[12px] sm:text-[13px] font-medium text-[var(--color-text-main)] hover:border-[var(--color-lime)] transition-colors"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" aria-hidden />
                <span className="truncate">
                  {isNewYear ? "Happy 2027, " : "Hey "}
                  <strong>{studentContext.firstName}</strong>
                  {studentContext.ticketCount > 0
                    ? ` · ${studentContext.ticketCount} ${studentContext.ticketCount === 1 ? "pass" : "passes"}`
                    : studentContext.college
                      ? ` · ${studentContext.college}`
                      : ""}
                </span>
                <ArrowRight className="w-3 h-3 shrink-0 text-[var(--color-lime)]" aria-hidden />
              </Link>
            ) : (
              <span className={isNewYear
                ? "mb-2.5 inline-flex items-center gap-2 rounded-full border border-[#E5C158]/45 bg-gradient-to-r from-[#E5C158]/14 via-[#8B5CF6]/10 to-[#E5C158]/14 px-3 py-1 text-[12px] sm:text-[12.5px] font-semibold text-[var(--color-text-main)] shadow-[0_6px_22px_-8px_rgba(229,193,88,0.35)]"
                : "mb-2.5 inline-flex items-center gap-2 rounded-full border border-[#D6B875]/40 bg-[#D6B875]/10 px-3 py-1 text-[12px] sm:text-[12.5px] font-semibold text-[var(--color-text-main)] shadow-[0_4px_18px_-8px_rgba(214,184,117,0.35)]"
              }>
                {isNewYear ? (
                  <>
                    <span>New Year &rsquo;27</span>
                    <span className="text-[var(--color-text-faint)]">·</span>
                  </>
                ) : (
                  <>
                    <Snowflake className="w-3.5 h-3.5 text-[var(--color-lime)] shrink-0" aria-hidden />
                    <span className="tabular-nums">
                      {countdown ? `2027 in ${countdown}` : "Winter Fest ’26"}
                    </span>
                    <span className="text-[var(--color-text-faint)]">·</span>
                  </>
                )}
                <span className="relative flex w-2 h-2 shrink-0" aria-hidden>
                  <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                <span className="text-[var(--color-text-muted)] font-medium">
                  {events.length > 0
                    ? `${events.length} live events`
                    : "New Year 2027"}
                </span>
              </span>
            )}

            <h1 className="text-[25px] sm:text-[32px] lg:text-[clamp(42px,4vw,58px)] font-bold leading-[1.1] tracking-[-0.025em]">
              {!isNewYear ? (
                <>
                  <span className="relative inline-block">
                    <SantaHat className="w-6 h-5 sm:w-8 sm:h-6 absolute -top-3.5 -left-2.5 sm:-top-5 sm:-left-3.5 -rotate-12 drop-shadow-[0_2px_6px_rgba(0,0,0,0.3)]" />
                    F
                  </span>
                  ind the fest.{" "}
                </>
              ) : (
                "Find the fest. "
              )}
              <span className={isNewYear ? "ny-gold-text" : "text-[var(--color-lime)]"}>Never miss</span>{" "}
              <span className="lg:block">the opportunity.</span>
            </h1>

            <p className="hidden sm:block mt-2.5 text-[15.5px] lg:text-[17px] leading-[1.5] text-[var(--color-text-muted)] max-w-[48ch]">
              {isNewYear
                ? `Fresh year, new fests. Discover hackathons, cultural nights, and workshops across ${campusCount || "multiple"} campuses — register in under a minute.`
                : `College fests, hackathons, and competitions across ${campusCount || "multiple"} campuses. Register online in under a minute.`}
            </p>
          </div>

          {/* Pill Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            role="search"
            aria-label="Search campus events and colleges"
            className="mt-3.5 sm:mt-5 max-w-[560px] mx-auto lg:mx-0"
          >
            <SearchAutocomplete
              inputId="hero-event-search"
              value={searchQuery}
              onChange={onSearchChange}
              onSubmitSearch={(q) => router.push(`/search?q=${encodeURIComponent(q)}`)}
              placeholder={isNewYear ? SEARCH_SUGGESTIONS[placeholderIdx] : "Search fests, hackathons, colleges..."}
              ariaLabel="Search events, hackathons, or colleges"
              rightSlot={
                <button
                  type="submit"
                  aria-label={searchQuery.trim() ? "Search events and colleges" : "Search events"}
                  className={isNewYear
                    ? "w-9 h-9 sm:w-auto sm:h-10 sm:px-5 rounded-full bg-[var(--color-lime)] text-[#070913] [[data-theme=light]_&]:text-white flex items-center justify-center gap-1.5 font-bold text-[13.5px] shrink-0 shadow-[0_0_20px_rgba(var(--lime-rgb),0.4)] hover:brightness-110 transition-all cursor-pointer touch-manipulation"
                    : "w-9 h-9 sm:w-auto sm:h-10 sm:px-5 rounded-full bg-[var(--color-lime)] text-white flex items-center justify-center gap-1.5 font-bold text-[13.5px] shrink-0 shadow-[0_0_20px_rgba(230,41,53,0.5)] hover:shadow-[0_0_26px_rgba(230,41,53,0.75)] hover:bg-[#CF1D29] transition-all cursor-pointer touch-manipulation"
                  }
                >
                  <Search className="w-4 h-4 sm:hidden" aria-hidden />
                  <span className="hidden sm:inline">{searchQuery.trim() ? `${matchCount} on page` : "Search"}</span>
                </button>
              }
            />

            {searchQuery.trim() && (
              <div
                aria-live="polite"
                className="mt-2 flex items-center justify-between gap-2 px-3 text-[12.5px] text-[var(--color-text-muted)]"
              >
                <span>
                  {matchCount > 0 ? (
                    <>
                      <strong className="text-[var(--color-text-main)]">{matchCount}</strong>{" "}
                      {matchCount === 1 ? "event below" : "events below"}
                    </>
                  ) : (
                    "No featured events below"
                  )}
                </span>
                <Link
                  href={`/search?q=${encodeURIComponent(searchQuery.trim())}`}
                  className="font-semibold text-[var(--color-lime)] hover:underline underline-offset-4"
                >
                  Search all events &amp; colleges →
                </Link>
              </div>
            )}
          </form>

          {/* Mobile "Your Next Pass" banner */}
          {studentContext?.nextPass && (
            <Link
              href={`/dashboard/tickets/${studentContext.nextPass.ticketId}`}
              className="lg:hidden mt-3 flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 max-w-[560px] mx-auto"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                  <QrCode className="w-4.5 h-4.5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-500">
                    Your pass · {studentContext.nextPass.eventDate}
                  </div>
                  <div className="text-[14px] font-bold text-[var(--color-text-main)] truncate">
                    {studentContext.nextPass.eventTitle}
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 shrink-0 text-emerald-500" aria-hidden />
            </Link>
          )}
        </div>

        {/* RIGHT: Desktop Wallet-Style Digital Fest Pass */}
        {(activeEvent || studentContext?.nextPass) && (
          <div className="hidden lg:block w-full max-w-[376px] ml-auto">
            {hasPass && (
              <div className="flex justify-center mb-3">
                <div role="group" aria-label="Spotlight view" className="inline-flex rounded-full border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-1">
                  <button
                    type="button"
                    aria-pressed={effectiveMode === "pass"}
                    onClick={() => setCardMode("pass")}
                    className={`px-3.5 py-1 rounded-full text-[12.5px] font-semibold transition-colors cursor-pointer ${
                      effectiveMode === "pass" ? "bg-[var(--color-lime)] text-[#0B0B08]" : "text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                    }`}
                  >
                    Your QR pass
                  </button>
                  <button
                    type="button"
                    aria-pressed={effectiveMode === "featured"}
                    onClick={() => setCardMode("featured")}
                    className={`px-3.5 py-1 rounded-full text-[12.5px] font-semibold transition-colors cursor-pointer ${
                      effectiveMode === "featured" ? "bg-[var(--color-lime)] text-[#0B0B08]" : "text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                    }`}
                  >
                    Featured fests
                  </button>
                </div>
              </div>
            )}

            <div className="stub-in">
              {effectiveMode === "pass" && studentContext?.nextPass ? (
                <div className="rounded-[24px] bg-[var(--color-ticket)] text-[var(--color-ticket-ink)] border border-[var(--color-border-bright)] overflow-hidden shadow-[0_24px_56px_-22px_rgba(0,0,0,0.48)]">
                  <div className="px-5 pt-3.5 pb-2.5 flex items-center justify-between gap-2 border-b border-[#0A1024]/10">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" aria-hidden /> Active entry pass
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[var(--color-ticket-muted)]">
                      {studentContext.nextPass.ticketNumber}
                    </span>
                  </div>

                  <div className="p-4">
                    <div className="relative h-[132px] rounded-2xl overflow-hidden bg-[#DDE2F0]">
                      {studentContext.nextPass.img ? (
                        <Image src={studentContext.nextPass.img} alt={studentContext.nextPass.eventTitle} fill priority sizes="376px" className="object-cover" />
                      ) : (
                        <TicketWelcome />
                      )}
                    </div>

                    <div className="mt-3.5 flex gap-3 items-start">
                      <div className="shrink-0 w-[46px] rounded-xl bg-[var(--color-marigold)] text-[#0B0B08] py-1.5 text-center leading-none">
                        <div className="text-[10.5px] font-bold uppercase">{splitDate(studentContext.nextPass.eventDate).month}</div>
                        <div className="mt-0.5 font-anton text-[21px]">{splitDate(studentContext.nextPass.eventDate).day}</div>
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-[16.5px] font-bold leading-snug line-clamp-2">{studentContext.nextPass.eventTitle}</h2>
                        <p className="mt-1 flex items-center gap-1 text-[12px] text-[var(--color-ticket-muted)] truncate">
                          <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden />
                          <span className="truncate">{studentContext.nextPass.venue}, {studentContext.nextPass.college}</span>
                        </p>
                      </div>
                    </div>

                    <div className="relative my-3.5 h-0" aria-hidden>
                      <div className="border-t-2 border-dashed border-[#0A1024]/15" />
                      <span className="absolute -left-6 -top-2.5 w-5 h-5 rounded-full bg-[var(--color-background)]" />
                      <span className="absolute -right-6 -top-2.5 w-5 h-5 rounded-full bg-[var(--color-background)]" />
                    </div>

                    <div className="flex items-center gap-3.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={studentContext.nextPass.qr}
                        alt={`QR ticket for ${studentContext.nextPass.eventTitle}`}
                        width={88}
                        height={88}
                        className="w-[88px] h-[88px] rounded-xl bg-white p-1 border border-black/10 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-bold">Ready at the gate</div>
                        <p className="text-[12px] text-[var(--color-ticket-muted)] mt-0.5">
                          Present this QR code for check-in.
                        </p>
                        <Link
                          href={`/dashboard/tickets/${studentContext.nextPass.ticketId}`}
                          className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0A1024] text-white py-2 px-3 text-[12.5px] font-bold hover:bg-black transition-colors"
                        >
                          <QrCode className="w-3.5 h-3.5" aria-hidden /> Open pass
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              ) : activeEvent ? (
                <div
                  role="region"
                  aria-roledescription="carousel"
                  aria-label="Featured campus events"
                  className={`${isNewYear ? "ny-card-accent" : "xmas-card-accent"} relative rounded-[24px] bg-[var(--color-ticket)] text-[var(--color-ticket-ink)] border border-[var(--color-border-bright)] overflow-hidden shadow-[0_24px_56px_-22px_rgba(0,0,0,0.48)]`}
                >
                  {isNewYear ? (
                    <span
                      aria-hidden="true"
                      className="block h-[3px] w-full bg-gradient-to-r from-[#C99E32] via-[#F3DF9B] to-[#6366F1]"
                    />
                  ) : (
                    <SnowCap className="absolute top-0 inset-x-0 z-[3]" />
                  )}
                  <div className="px-4 pt-3 pb-2.5 flex items-center justify-between gap-2 border-b border-[#0A1024]/8">
                    <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-[var(--color-ticket-muted)]">
                      {!isNewYear && <Snowflake className="w-3.5 h-3.5 text-[#E62935]" aria-hidden />}
                      {isNewYear ? "2027 Pick" : "Holiday Pick"}
                    </span>

                    {featured.length > 1 && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11.5px] font-semibold text-[var(--color-ticket-muted)] tabular-nums mr-0.5">
                          {safeSlideIdx + 1}/{featured.length}
                        </span>
                        <button
                          type="button"
                          onClick={prevSlide}
                          aria-label="Previous featured event"
                          className="w-7 h-7 rounded-full border border-[#0A1024]/15 bg-white flex items-center justify-center text-[#0A1024] hover:bg-[#EEF1F9] transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={nextSlide}
                          aria-label="Next featured event"
                          className="w-7 h-7 rounded-full border border-[#0A1024]/15 bg-white flex items-center justify-center text-[#0A1024] hover:bg-[#EEF1F9] transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="p-4">
                    <div className="relative aspect-[16/9] rounded-2xl overflow-hidden bg-[#DDE2F0]">
                      {activeEvent.img ? (
                        <Image src={activeEvent.img} alt={activeEvent.title} fill priority sizes="376px" className="object-cover" />
                      ) : (
                        <TicketWelcome />
                      )}
                      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                        <span className="rounded-lg bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white">
                          {activeEvent.cat.charAt(0) + activeEvent.cat.slice(1).toLowerCase()}
                        </span>
                        {activeEvent.priceLabel && (
                          <span className="rounded-lg bg-[var(--color-marigold)] px-2.5 py-1 text-[11px] font-extrabold text-[#0B0B08]">
                            {activeEvent.priceLabel}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="sr-only" aria-live="polite">
                      Featured event {safeSlideIdx + 1} of {featured.length}: {activeEvent.title}
                    </p>

                    <div className="mt-3.5 flex gap-3 items-start">
                      <div className="shrink-0 w-[46px] rounded-xl bg-[var(--color-marigold)] text-[#0B0B08] py-1.5 text-center leading-none">
                        <div className="text-[10.5px] font-bold uppercase">{splitDate(activeEvent.date).month}</div>
                        <div className="mt-0.5 font-anton text-[21px]">{splitDate(activeEvent.date).day}</div>
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-[16.5px] font-bold leading-snug line-clamp-2">{activeEvent.title}</h2>
                        <p className="mt-1 flex items-center gap-1 text-[12px] text-[var(--color-ticket-muted)] truncate">
                          <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden />
                          <span className="truncate">{activeEvent.college} · {activeEvent.venue}</span>
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      {activeEvent.slug ? (
                        <Link
                          href={`/events/${activeEvent.slug}`}
                          className="inline-flex items-center justify-center rounded-xl border border-[#0A1024]/15 bg-white py-2.5 px-3 text-[13px] font-bold text-[#0A1024] hover:bg-[#EEF1F9] transition-colors"
                        >
                          Details
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenDetails(activeEvent.id)}
                          className="inline-flex items-center justify-center rounded-xl border border-[#0A1024]/15 bg-white py-2.5 px-3 text-[13px] font-bold text-[#0A1024] hover:bg-[#EEF1F9] transition-colors cursor-pointer"
                        >
                          Details
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenRegister(activeEvent.id)}
                        className="inline-flex items-center justify-center rounded-xl bg-[var(--color-lime)] py-2.5 px-3 text-[13px] font-bold text-white hover:bg-[#B91C2B] transition-colors cursor-pointer"
                      >
                        {activeEvent.isRegistered ? "Registered" : "Get ticket"}
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
      {!isNewYear && <HeroSnowbank />}
    </section>
  );
}

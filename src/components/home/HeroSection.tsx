"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  QrCode,
  Search,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, useReducedMotion } from "framer-motion";
import type { Event, StudentPassPreview } from "@/types";
import { TicketWelcome } from "./TicketWelcome";

interface HeroSectionProps {
  events: Event[];
  campusCount: number;
  /** QR code image (data URL) shown on the sample digital pass */
  qr: string;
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
  qr,
  searchQuery,
  onSearchChange,
  matchCount,
  studentContext,
  onOpenDetails,
  onOpenRegister,
}: HeroSectionProps) {
  const router = useRouter();
  const reduce = useReducedMotion();

  const featured = events.slice(0, 5);
  const [slideIdx, setSlideIdx] = useState(0);
  const safeSlideIdx = featured.length > 0 ? slideIdx % featured.length : 0;
  const activeEvent = featured[safeSlideIdx] ?? events[0];

  const hasPass = !!studentContext?.nextPass;
  const [cardMode, setCardMode] = useState<"pass" | "featured">(hasPass ? "pass" : "featured");
  const effectiveMode = hasPass ? cardMode : "featured";

  const [note, setNote] = useState<"registered" | "checkedIn">("registered");
  useEffect(() => {
    if (reduce || effectiveMode !== "featured") return;
    const t = setTimeout(
      () => setNote((n) => (n === "registered" ? "checkedIn" : "registered")),
      note === "registered" ? 3600 : 4400
    );
    return () => clearTimeout(t);
  }, [note, reduce, effectiveMode]);

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-6, 6]), { stiffness: 120, damping: 18 });
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [5, -5]), { stiffness: 120, damping: 18 });

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onPointerLeave = () => {
    px.set(0);
    py.set(0);
  };

  const scrollToFeed = () => {
    const el = document.getElementById("events");
    if (el) el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim() && matchCount === 0) {
      router.push(`/events?q=${encodeURIComponent(searchQuery.trim())}`);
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
    <section
      id="home"
      className="relative isolate overflow-hidden pt-[76px] sm:pt-[104px] pb-2 lg:pb-10"
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      {/* Subtle ambient glow (desktop) */}
      <div
        aria-hidden
        className="hidden lg:block absolute inset-0 -z-10 opacity-35 [background-image:linear-gradient(var(--color-border)_1px,transparent_1px),linear-gradient(90deg,var(--color-border)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_75%_60%_at_70%_35%,#000_0%,transparent_75%)]"
      />
      <div
        aria-hidden
        className="hidden sm:block absolute -z-10 -top-24 right-[-10%] w-[640px] h-[640px] rounded-full blur-[120px] opacity-30"
        style={{ background: "radial-gradient(circle at 35% 35%, rgba(29,78,216,.48), rgba(220,34,41,.22) 55%, transparent 72%)" }}
      />

      <div className="max-w-[1360px] mx-auto px-4 sm:px-10 grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-4 lg:gap-10 items-center">
        {/* LEFT: Google-Search-Inspired Clean Mobile Top & Desktop Command Center */}
        <div className="min-w-0">
          {/* Mobile: ultra-clean Google-style centered wordmark/prompt; Desktop: status + bold headline */}
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            {studentContext ? (
              <Link
                href={studentContext.ticketCount > 0 ? "/dashboard/tickets" : "/dashboard"}
                className="mb-2.5 inline-flex max-w-full items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-1 text-[12px] sm:text-[13px] font-medium text-[var(--color-text-main)] hover:border-[var(--color-lime)] transition-colors"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" aria-hidden />
                <span className="truncate">
                  Hey <strong>{studentContext.firstName}</strong>
                  {studentContext.ticketCount > 0
                    ? ` · ${studentContext.ticketCount} ${studentContext.ticketCount === 1 ? "pass" : "passes"}`
                    : studentContext.college
                      ? ` · ${studentContext.college}`
                      : ""}
                </span>
                <ArrowRight className="w-3 h-3 shrink-0 text-[var(--color-lime)]" aria-hidden />
              </Link>
            ) : (
              <span className="mb-2 hidden lg:inline-flex items-center gap-2 text-[13px] font-medium text-[var(--color-text-muted)]">
                <span className="relative flex w-2 h-2 shrink-0" aria-hidden>
                  <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                {events.length > 0
                  ? `${events.length} live events across ${campusCount || 10} campuses`
                  : "Campus fests & instant QR passes"}
              </span>
            )}

            <h1 className="text-[25px] sm:text-[32px] lg:text-[clamp(42px,4vw,58px)] font-bold leading-[1.1] tracking-[-0.025em]">
              Find the fest.{" "}
              <span className="text-[var(--color-lime)] lg:block">Walk in with a QR.</span>
            </h1>

            <p className="hidden sm:block mt-2.5 text-[15.5px] lg:text-[17px] leading-[1.5] text-[var(--color-text-muted)] max-w-[48ch]">
              Inter-college fests, hackathons, and cultural nights across {campusCount || "top"} campuses — book in seconds.
            </p>
          </div>

          {/* Google-Search-Inspired Pill Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            role="search"
            aria-label="Search campus events"
            className="mt-3.5 sm:mt-5 max-w-[560px] mx-auto lg:mx-0"
          >
            <div className="relative flex items-center h-[48px] sm:h-[52px] rounded-full border border-[var(--color-border-bright)] bg-[var(--search-surface)] pl-4 pr-1.5 shadow-[0_6px_24px_-10px_rgba(0,0,0,0.35)] focus-within:border-[var(--color-lime)] focus-within:ring-2 focus-within:ring-[var(--color-lime)]/20 transition-all overflow-hidden">
              <Search className="w-[18px] h-[18px] text-[var(--color-text-faint)] shrink-0 pointer-events-none" aria-hidden />
              <label htmlFor="hero-event-search" className="sr-only">
                Search events, hackathons, or colleges
              </label>
              <input
                id="hero-event-search"
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search fests, hackathons, colleges..."
                className="input-seamless w-full bg-transparent px-3 py-2 text-[16px] sm:text-[15px] text-[var(--color-text-main)] placeholder:text-[var(--color-text-faint)] focus:outline-none min-w-0 rounded-full"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Clear search"
                  className="p-2 rounded-full text-[var(--color-text-faint)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)] transition-colors cursor-pointer shrink-0 mr-1"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="submit"
                aria-label={searchQuery.trim() ? "View matching events" : "Search events"}
                className="w-9 h-9 sm:w-auto sm:h-10 sm:px-4 rounded-full bg-[var(--color-lime)] text-[#0B0B08] flex items-center justify-center gap-1.5 font-bold text-[13.5px] shrink-0 hover:bg-[var(--color-butter)] transition-colors cursor-pointer touch-manipulation"
              >
                <Search className="w-4 h-4 sm:hidden" aria-hidden />
                <span className="hidden sm:inline">{searchQuery.trim() ? `${matchCount} found` : "Search"}</span>
              </button>
            </div>

            {searchQuery.trim() && (
              <div
                aria-live="polite"
                className="mt-2 flex items-center justify-between gap-2 px-3 text-[12.5px] text-[var(--color-text-muted)]"
              >
                <span>
                  {matchCount > 0 ? (
                    <>
                      About <strong className="text-[var(--color-text-main)]">{matchCount}</strong>{" "}
                      {matchCount === 1 ? "result" : "results"}
                    </>
                  ) : (
                    "No spotlight matches"
                  )}
                </span>
                <Link
                  href={`/events?q=${encodeURIComponent(searchQuery.trim())}`}
                  className="font-semibold text-[var(--color-lime)] hover:underline underline-offset-4"
                >
                  Search all events →
                </Link>
              </div>
            )}
          </form>

          {/* Mobile Google-OneBox style "Your Next Pass" banner (when signed in with a ticket) */}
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

            <motion.div style={{ rotateX, rotateY }} className="[perspective:1100px]">
              <div className="stub-in">
                {effectiveMode === "pass" && studentContext?.nextPass ? (
                  <div className="rounded-[26px] bg-[var(--color-ticket)] text-[var(--color-ticket-ink)] border border-[var(--color-border-bright)] overflow-hidden shadow-[0_28px_64px_-22px_rgba(0,0,0,0.58)]">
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
                            Present this QR for instant check-in.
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
                    className="rounded-[26px] bg-[var(--color-ticket)] text-[var(--color-ticket-ink)] border border-[var(--color-border-bright)] overflow-hidden shadow-[0_28px_64px_-22px_rgba(0,0,0,0.58)]"
                  >
                    <div className="px-4 pt-3 pb-2.5 flex items-center justify-between gap-2 border-b border-[#0A1024]/8">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={note}
                          initial={reduce ? false : { opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 4 }}
                          transition={{ duration: 0.2 }}
                          className="inline-flex items-center gap-1.5 text-[12px] font-bold text-emerald-700"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden />
                          {note === "registered" ? "1-tap QR ticket" : "Instant gate check-in"}
                        </motion.span>
                      </AnimatePresence>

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
                      <div className="relative h-[138px] rounded-2xl overflow-hidden bg-[#DDE2F0]">
                        {activeEvent.img ? (
                          <Image src={activeEvent.img} alt={activeEvent.title} fill priority sizes="376px" className="object-cover" />
                        ) : (
                          <TicketWelcome />
                        )}
                        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                          <span className="rounded-lg bg-black/65 backdrop-blur px-2.5 py-1 text-[11px] font-semibold text-white">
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

                      <div className="relative my-3.5 h-0" aria-hidden>
                        <div className="border-t-2 border-dashed border-[#0A1024]/15" />
                        <span className="absolute -left-6 -top-2.5 w-5 h-5 rounded-full bg-[var(--color-background)]" />
                        <span className="absolute -right-6 -top-2.5 w-5 h-5 rounded-full bg-[var(--color-background)]" />
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="relative w-[72px] h-[72px] shrink-0 rounded-xl bg-white p-1 border border-black/10">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={qr} alt="Example QR pass preview" width={72} height={72} className="w-full h-full" />
                          <span
                            aria-hidden
                            className="qr-scan absolute -left-1 -right-1 h-[2px] rounded-full bg-[var(--color-lime)] shadow-[0_0_10px_1px_var(--color-lime)] opacity-0"
                          />
                        </div>
                        <div className="flex-1 grid grid-cols-2 gap-2">
                          {activeEvent.slug ? (
                            <Link
                              href={`/events/${activeEvent.slug}`}
                              className="inline-flex items-center justify-center rounded-xl border border-[#0A1024]/15 bg-white py-2.5 px-2 text-[12.5px] font-bold text-[#0A1024] hover:bg-[#EEF1F9] transition-colors"
                            >
                              Details
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenDetails(activeEvent.id)}
                              className="inline-flex items-center justify-center rounded-xl border border-[#0A1024]/15 bg-white py-2.5 px-2 text-[12.5px] font-bold text-[#0A1024] hover:bg-[#EEF1F9] transition-colors cursor-pointer"
                            >
                              Details
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenRegister(activeEvent.id)}
                            className="inline-flex items-center justify-center rounded-xl bg-[#DC2229] py-2.5 px-2 text-[12.5px] font-bold text-white hover:bg-[#B91C22] transition-colors cursor-pointer"
                          >
                            {activeEvent.isRegistered ? "Registered" : "Get ticket"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </section>
  );
}

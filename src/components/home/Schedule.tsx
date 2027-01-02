"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, Bookmark, CalendarDays, CheckCircle2, LayoutGrid, List, MapPin, Search, Tag, Users, X } from "lucide-react";
import { toast } from "sonner";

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
import type { Event } from "@/types";
import { SaveButton } from "@/components/shared/SaveButton";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { AdaptiveEventImage } from "@/components/events/AdaptiveEventImage";
import { SantaHat, SnowCap } from "@/components/shared/ChristmasIcons";
import { useNewYearState } from "@/lib/use-new-year-state";

export interface DiscoveryCategory {
  name: string;
  count: string;
  icon: string;
  glow: string;
  slug: string;
  nearestCity?: string;
  trending?: boolean;
}

interface ScheduleProps {
  events: Event[];
  totalEventsCount: number;
  categories: DiscoveryCategory[];
  selectedCategory: string;
  onSelectCategory: (slug: string) => void;
  onlyFree: boolean;
  onToggleFree: () => void;
  onlyTeam: boolean;
  onToggleTeam: () => void;
  onlyThisWeek: boolean;
  onToggleThisWeek: () => void;
  searchQuery: string;
  onClearAll: () => void;
  isAuthenticated: boolean;
  onOpenDetails: (eventId: string) => void;
  onOpenRegister: (eventId: string) => void;
}

function splitDate(date: string) {
  const [month = "", day = ""] = date.split(" ");
  return { month, day };
}

function groupByDay(events: Event[]) {
  const sorted = [...events].sort((a, b) => (a.dateISO ?? "").localeCompare(b.dateISO ?? ""));
  const groups: { date: string; events: Event[] }[] = [];
  for (const e of sorted) {
    const last = groups[groups.length - 1];
    if (last && last.date === e.date) last.events.push(e);
    else groups.push({ date: e.date, events: [e] });
  }
  return groups;
}

function formatTeamLabel(ev: Event) {
  if (ev.eventType === "TEAM") {
    if (ev.teamMinSize && ev.teamMaxSize && ev.teamMaxSize > 1) {
      return ev.teamMinSize === ev.teamMaxSize ? `Team of ${ev.teamMaxSize}` : `Team ${ev.teamMinSize}–${ev.teamMaxSize}`;
    }
    return "Team";
  }
  return "Solo";
}

function getSeatMeta(event: Event) {
  const soldOut = event.seatsLeft !== null && event.seatsLeft !== undefined && event.seatsLeft <= 0;
  const text = event.isRegistered
    ? "Registered"
    : soldOut
      ? "Sold out"
      : event.hideSeats
        ? "Open"
        : event.seatsLeft !== null && event.seatsLeft !== undefined
          ? event.seatsLeft <= 25
            ? `Only ${event.seatsLeft} left`
            : `${event.seatsLeft} seats left`
          : event.participants;

  const tone = event.isRegistered
    ? "text-emerald-500"
    : soldOut
      ? "text-red-500"
      : event.seatsLeft !== null && event.seatsLeft !== undefined && event.seatsLeft <= 25
        ? "text-[var(--color-marigold)]"
        : "text-[var(--color-text-faint)]";

  return { soldOut, text, tone };
}

function EventBookmarkControl({
  event,
  isAuthenticated,
  variant = "overlay",
}: {
  event: Event;
  isAuthenticated: boolean;
  variant?: "overlay" | "inline";
}) {
  const router = useRouter();
  if (isAuthenticated) {
    return <SaveButton eventId={event.id} initialSaved={!!event.isSaved} size="sm" />;
  }
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toast("Sign in to save events to your shortlist", {
          action: { label: "Log in", onClick: () => router.push("/login") },
        });
      }}
      aria-label={`Save ${event.title}`}
      className={
        variant === "overlay"
          ? "inline-flex items-center justify-center rounded-full border border-white/25 bg-black/55 backdrop-blur-sm p-2 text-white/90 hover:text-white hover:border-white/50 transition-colors cursor-pointer"
          : "inline-flex items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-2 text-[var(--color-text-muted)] hover:text-[var(--color-lime)] transition-colors cursor-pointer"
      }
    >
      <Bookmark className="w-3.5 h-3.5" />
    </button>
  );
}

function EventActionPill({
  event,
  soldOut,
  onOpenRegister,
  compact = false,
}: {
  event: Event;
  soldOut: boolean;
  onOpenRegister: (eventId: string) => void;
  compact?: boolean;
}) {
  if (event.isRegistered) {
    return (
      <Link
        href="/dashboard/tickets"
        className={`relative z-20 inline-flex items-center gap-1 rounded-full bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition-colors shrink-0 touch-manipulation ${
          compact ? "px-3.5 py-1.5 text-[12.5px]" : "px-4 py-2 text-[13px]"
        }`}
      >
        Pass <ArrowRight className="w-3.5 h-3.5" aria-hidden />
      </Link>
    );
  }
  return (
    <button
      type="button"
      disabled={soldOut}
      onClick={() => onOpenRegister(event.id)}
      className={`relative z-20 btn btn-primary !rounded-full shrink-0 disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation ${
        compact ? "!py-1.5 !px-3.5 !text-[12.5px]" : "!py-2 !px-4 !text-[13px]"
      }`}
    >
      Get ticket
    </button>
  );
}

export function Schedule({
  events,
  totalEventsCount,
  categories,
  selectedCategory,
  onSelectCategory,
  onlyFree,
  onToggleFree,
  onlyTeam,
  onToggleTeam,
  onlyThisWeek,
  onToggleThisWeek,
  searchQuery,
  onClearAll,
  isAuthenticated,
  onOpenDetails,
  onOpenRegister,
}: ScheduleProps) {
  const [viewMode, setViewMode] = useState<"grid" | "timeline">("grid");
  const [showAllEvents, setShowAllEvents] = useState(false);
  const reduce = usePrefersReducedMotion();
  const { unlocked: isNewYear } = useNewYearState();

  if (totalEventsCount === 0) {
    return (
      <section id="schedule" className="py-16 sm:py-24 px-5 sm:px-10 max-w-[1360px] mx-auto">
        <div className="rounded-3xl border border-dashed border-[var(--color-border-bright)] bg-[var(--color-card)] px-6 py-12 text-center">
          <CalendarDays className="w-9 h-9 mx-auto text-[var(--color-text-faint)] mb-3" aria-hidden />
          <h2 className="text-[22px] font-bold">No upcoming events right now</h2>
          <p className="mt-1.5 text-[14.5px] text-[var(--color-text-muted)] max-w-md mx-auto">
            New college fests, hackathons, and workshops are added regularly. You can explore previous events in our archive.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Link href="/events/past" className="btn btn-primary !py-2.5 !px-5 !text-[14px]">
              Explore Past Events Archive
            </Link>
            <Link href="/events" className="btn btn-glass !py-2.5 !px-5 !text-[14px]">
              Browse All Events
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const liveCategories = categories.filter((c) => !c.count.startsWith("0 "));
  const hasActiveFilters = Boolean(selectedCategory || onlyFree || onlyTeam || onlyThisWeek || searchQuery.trim());
  const visibleEvents = hasActiveFilters || showAllEvents ? events : events.slice(0, 6);
  const hiddenCount = events.length - visibleEvents.length;

  const exploreAllHref = selectedCategory
    ? `/events?category=${encodeURIComponent(selectedCategory)}`
    : searchQuery.trim()
      ? `/events?q=${encodeURIComponent(searchQuery.trim())}`
      : "/events";

  return (
    <section id="events" className="pt-2 sm:pt-6 pb-10 sm:pb-16">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-10">
        {/* Category Filter Bar: underline tabs before midnight, tactile pill chips after */}
        <div
          className={
            isNewYear
              ? "md:sticky md:top-[69px] z-[40] -mx-4 px-4 sm:mx-0 sm:px-0 py-2 bg-[color-mix(in_srgb,var(--color-background)_92%,transparent)] md:backdrop-blur-md border-b border-[var(--color-border)]/70"
              : "md:sticky md:top-[69px] z-[40] -mx-4 px-4 sm:mx-0 sm:px-0 bg-[color-mix(in_srgb,var(--color-background)_95%,transparent)] md:backdrop-blur-md"
          }
        >
          <div
            role="group"
            aria-label="Filter events by category"
            className={
              isNewYear
                ? "-mx-4 px-4 sm:mx-0 sm:px-0 flex items-center gap-2 overflow-x-auto scrollbar-hide overscroll-x-contain py-1"
                : "-mx-4 px-4 sm:mx-0 sm:px-0 flex items-center gap-5 sm:gap-6 overflow-x-auto scrollbar-hide overscroll-x-contain border-b border-[var(--color-border)] [mask-image:linear-gradient(to_right,#000_92%,transparent)] sm:[mask-image:none]"
            }
          >
            <button
              type="button"
              aria-pressed={selectedCategory === ""}
              onClick={() => onSelectCategory("")}
              className={
                isNewYear
                  ? `shrink-0 px-4 py-2 rounded-full text-[13px] sm:text-[13.5px] font-bold border transition-all duration-200 cursor-pointer touch-manipulation ${
                      selectedCategory === ""
                        ? "bg-[var(--color-lime)] text-[#070913] [[data-theme=light]_&]:text-white border-[var(--color-lime)] shadow-[0_6px_18px_-6px_rgba(var(--lime-rgb),0.48)]"
                        : "bg-[var(--color-card)] border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-lime)]/45 hover:text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)]"
                    }`
                  : `relative shrink-0 py-3 text-[14px] font-semibold transition-colors cursor-pointer touch-manipulation ${
                      selectedCategory === ""
                        ? "text-[var(--color-text-main)] after:absolute after:inset-x-0 after:bottom-0 after:h-[2.5px] after:rounded-full after:bg-[var(--color-lime)]"
                        : "text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                    }`
              }
            >
              {isNewYear ? "All Events" : "All"}
            </button>
            {liveCategories.map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectCategory(active ? "" : cat.slug)}
                  className={
                    isNewYear
                      ? `shrink-0 px-3.5 py-2 rounded-full inline-flex items-center gap-2 text-[13px] sm:text-[13.5px] font-semibold border transition-all duration-200 cursor-pointer touch-manipulation ${
                          active
                            ? "bg-[var(--color-lime)] text-[#070913] [[data-theme=light]_&]:text-white border-[var(--color-lime)] shadow-[0_6px_18px_-6px_rgba(var(--lime-rgb),0.48)]"
                            : "bg-[var(--color-card)] border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-lime)]/45 hover:text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)]"
                        }`
                      : `relative shrink-0 py-3 inline-flex items-center gap-1.5 text-[14px] font-semibold transition-colors cursor-pointer touch-manipulation ${
                          active
                            ? "text-[var(--color-text-main)] after:absolute after:inset-x-0 after:bottom-0 after:h-[2.5px] after:rounded-full after:bg-[var(--color-lime)]"
                            : "text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                        }`
                  }
                >
                  <CategoryIcon
                    slug={cat.slug}
                    className={`w-3.5 h-3.5 shrink-0 ${isNewYear && !active ? "text-[var(--color-lime)] opacity-85" : ""}`}
                  />
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>

          {/* Slim Google "Tools / Filters" Row + View Toggle */}
          <div className="py-2.5 flex items-center justify-between gap-3">
            <div className="-mx-4 pl-4 sm:mx-0 sm:pl-0 flex items-center gap-2 overflow-x-auto scrollbar-hide overscroll-x-contain min-w-0">
              <button
                type="button"
                aria-pressed={onlyFree}
                onClick={onToggleFree}
                className={`shrink-0 inline-flex items-center gap-1 px-3 py-1 rounded-full text-[12.5px] font-semibold border transition-colors cursor-pointer touch-manipulation ${
                  onlyFree
                    ? "bg-[var(--color-lime)] text-[#0B0B08] border-[var(--color-lime)]"
                    : "bg-transparent border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-border-bright)]"
                }`}
              >
                <Tag className="w-3 h-3" aria-hidden /> Free
              </button>
              <button
                type="button"
                aria-pressed={onlyTeam}
                onClick={onToggleTeam}
                className={`shrink-0 inline-flex items-center gap-1 px-3 py-1 rounded-full text-[12.5px] font-semibold border transition-colors cursor-pointer touch-manipulation ${
                  onlyTeam
                    ? "bg-[var(--color-lime)] text-[#0B0B08] border-[var(--color-lime)]"
                    : "bg-transparent border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-border-bright)]"
                }`}
              >
                <Users className="w-3 h-3" aria-hidden /> Team
              </button>
              <button
                type="button"
                aria-pressed={onlyThisWeek}
                onClick={onToggleThisWeek}
                className={`shrink-0 inline-flex items-center gap-1 px-3 py-1 rounded-full text-[12.5px] font-semibold border transition-colors cursor-pointer touch-manipulation ${
                  onlyThisWeek
                    ? "bg-[var(--color-lime)] text-[#0B0B08] border-[var(--color-lime)]"
                    : "bg-transparent border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-border-bright)]"
                }`}
              >
                <CalendarDays className="w-3 h-3" aria-hidden /> This week
              </button>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onClearAll}
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12.5px] font-semibold text-[var(--color-text-faint)] hover:text-[var(--color-text-main)] cursor-pointer"
                >
                  <X className="w-3 h-3" aria-hidden /> Clear
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div
                role="group"
                aria-label="Event layout"
                className="inline-flex items-center rounded-full border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-pressed={viewMode === "grid"}
                  aria-label="Cards view"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] font-semibold transition-colors cursor-pointer touch-manipulation ${
                    viewMode === "grid"
                      ? "bg-[var(--color-lime)] text-[#0B0B08]"
                      : "text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" aria-hidden />
                  <span className="hidden sm:inline">Cards</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("timeline")}
                  aria-pressed={viewMode === "timeline"}
                  aria-label="Timeline view"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] font-semibold transition-colors cursor-pointer touch-manipulation ${
                    viewMode === "timeline"
                      ? "bg-[var(--color-lime)] text-[#0B0B08]"
                      : "text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                  }`}
                >
                  <List className="w-3.5 h-3.5" aria-hidden />
                  <span className="hidden sm:inline">Timeline</span>
                </button>
              </div>

              <Link
                href={exploreAllHref}
                className="hidden sm:inline-flex items-center gap-1 text-[13.5px] font-semibold text-[var(--color-lime)] hover:underline underline-offset-4"
              >
                All events <ArrowRight className="w-3.5 h-3.5" aria-hidden />
              </Link>
            </div>
          </div>

          {hasActiveFilters && (
            <div aria-live="polite" className="pb-2 flex items-center justify-between gap-2 text-[12.5px] text-[var(--color-text-muted)]">
              <span>
                <strong className="text-[var(--color-text-main)]">{events.length}</strong>{" "}
                {events.length === 1 ? "result" : "results"}
                {searchQuery.trim() ? ` for “${searchQuery.trim()}”` : ""}
              </span>
              <Link href={exploreAllHref} className="font-semibold text-[var(--color-lime)] hover:underline underline-offset-4">
                Full directory →
              </Link>
            </div>
          )}
        </div>

        {/* Empty State */}
        {events.length === 0 ? (
          <div className="mt-2 rounded-3xl border border-dashed border-[var(--color-border-bright)] bg-[var(--color-card)] px-6 py-12 text-center">
            <Search className="w-9 h-9 mx-auto text-[var(--color-text-faint)] mb-3" aria-hidden />
            <h2 className="text-[19px] font-bold">No matching events found</h2>
            <p className="mt-1.5 text-[14.5px] text-[var(--color-text-muted)] max-w-md mx-auto">
              Try clearing a filter, or search the full directory across all campuses and dates.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button type="button" onClick={onClearAll} className="btn btn-glass !py-2.5 !px-5 !text-[14px]">
                Reset filters
              </button>
              <Link href={exploreAllHref} className="btn btn-primary !py-2.5 !px-5 !text-[14px]">
                Search all events
              </Link>
            </div>
          </div>
        ) : viewMode === "grid" ? (
          <>
            {/* MOBILE GOOGLE-SEARCH RICH RESULT LIST (< sm): 3+ events visible per screen */}
            <div className="sm:hidden space-y-2.5 mt-1">
              {visibleEvents.map((event) => {
                const eventHref = event.slug ? `/events/${event.slug}` : null;
                const { soldOut, text: seatText, tone: seatTone } = getSeatMeta(event);
                const collegeInitial = (event.college || "C").charAt(0).toUpperCase();

                return (
                  <article
                    key={event.id}
                    className={`${isNewYear ? "ny-card-accent" : "xmas-card-accent"} group relative overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-3.5 pt-4 transition-all duration-200 hover:-translate-y-1 hover:scale-[1.015] active:scale-[0.985] motion-reduce:transform-none hover:border-[var(--color-lime)]/55 hover:bg-[var(--color-card-hover)] hover:!shadow-[0_18px_40px_-14px_rgba(var(--lime-rgb),0.22),0_12px_28px_-14px_rgba(10,16,36,0.22)] active:bg-[var(--color-card-hover)]`}
                  >
                    {!isNewYear && <SnowCap className="absolute top-0 inset-x-0 z-[3]" />}
                    {/* Google-style Source Line (College + Date) */}
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          aria-hidden
                          className="w-5 h-5 rounded-full bg-[color-mix(in_srgb,var(--color-lime)_16%,var(--color-bg-elevated))] text-[var(--color-lime)] text-[11px] font-bold flex items-center justify-center shrink-0"
                        >
                          {collegeInitial}
                        </span>
                        <span className="text-[12.5px] font-medium text-[var(--color-text-main)] truncate">
                          {event.college}
                        </span>
                        {event.verified && (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-500" aria-label="Verified organizer" />
                        )}
                      </div>
                      <span className="text-[12px] font-bold text-[var(--color-lime)] shrink-0">
                        {event.date}
                      </span>
                    </div>

                    {/* Google-style Split: Text Snippet Left + Square Thumbnail Right */}
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-[16.5px] font-bold leading-snug line-clamp-2 group-hover:text-[var(--color-lime)] transition-colors">
                          {eventHref ? (
                            <Link href={eventHref} className="after:absolute after:inset-0 after:z-10">
                              {event.title}
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenDetails(event.id)}
                              className="text-left cursor-pointer after:absolute after:inset-0 after:z-10"
                            >
                              {event.title}
                            </button>
                          )}
                        </h3>

                        <p className="mt-1 text-[12.5px] text-[var(--color-text-muted)] line-clamp-1">
                          {event.venue}
                        </p>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px]">
                          <span className="text-[var(--color-text-faint)]">
                            {event.cat.charAt(0) + event.cat.slice(1).toLowerCase()}
                          </span>
                          {event.priceLabel && (
                            <>
                              <span aria-hidden className="text-[var(--color-border-bright)]">·</span>
                              <span className={`font-bold ${event.isFree ? "text-emerald-500" : "text-[var(--color-marigold)]"}`}>
                                {event.priceLabel}
                              </span>
                            </>
                          )}
                          <span aria-hidden className="text-[var(--color-border-bright)]">·</span>
                          <span className="text-[var(--color-text-faint)]">{formatTeamLabel(event)}</span>
                        </div>
                      </div>

                      <div className="relative shrink-0">
                        {!isNewYear && (
                          <SantaHat className="w-5 h-4 absolute -top-2 -right-1.5 rotate-12 z-[4] drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)]" />
                        )}
                        <div className="relative w-[84px] h-[84px] rounded-xl overflow-hidden bg-[var(--color-bg-elevated)] border border-[var(--color-border)]">
                          {event.img ? (
                            <AdaptiveEventImage
                              src={event.img}
                              alt={event.title}
                              sizes="84px"
                              coverClassName="transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <CalendarDays className="w-6 h-6 text-[var(--color-text-faint)]" aria-hidden />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Slim Bottom Action Strip */}
                    <div className="mt-3 pt-2.5 border-t border-[var(--color-border)] flex items-center justify-between gap-2">
                      <span className={`text-[12px] font-semibold truncate ${seatTone}`}>{seatText}</span>
                      <div className="relative z-20 flex items-center gap-2 shrink-0">
                        <EventBookmarkControl event={event} isAuthenticated={isAuthenticated} variant="inline" />
                        <EventActionPill event={event} soldOut={soldOut} onOpenRegister={onOpenRegister} compact />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* TABLET & DESKTOP CLEAN VISUAL GRID (sm+) */}
            <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-2">
              {visibleEvents.map((event, idx) => {
                const eventHref = event.slug ? `/events/${event.slug}` : null;
                const { soldOut, text: seatText, tone: seatTone } = getSeatMeta(event);

                return (
                  <article
                    key={event.id}
                    className={`${isNewYear ? "ny-card-accent" : "xmas-card-accent"} group relative flex flex-col rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] overflow-hidden hover:border-[var(--color-lime)]/55 hover:bg-[var(--color-card-hover)] hover:-translate-y-1 hover:scale-[1.015] active:scale-[0.99] motion-reduce:transform-none hover:!shadow-[0_22px_48px_-16px_rgba(var(--lime-rgb),0.22),0_14px_32px_-16px_rgba(10,16,36,0.28)] transition-all duration-200`}
                  >
                    {!isNewYear && <SnowCap className="absolute top-0 inset-x-0 z-[3]" />}
                    <div className="relative aspect-[16/9] bg-[var(--color-bg-elevated)] overflow-hidden">
                      {event.img ? (
                        <AdaptiveEventImage
                          src={event.img}
                          alt={event.title}
                          priority={idx < 3}
                          sizes="(max-width: 1024px) 50vw, 33vw"
                          coverClassName="transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[var(--color-coral)]/20 to-[var(--color-lime)]/15">
                          <CalendarDays className="w-10 h-10 text-[var(--color-text-faint)]" aria-hidden />
                        </div>
                      )}
                      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15" />

                      <span className="absolute top-3 left-3 rounded-lg bg-black/60 backdrop-blur-md px-2.5 py-1 text-[12px] font-semibold text-white">
                        {event.cat.charAt(0) + event.cat.slice(1).toLowerCase()}
                      </span>

                      <div className="absolute top-3 right-3 z-20">
                        <EventBookmarkControl event={event} isAuthenticated={isAuthenticated} variant="overlay" />
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] font-bold uppercase tracking-wide">
                        <span className="text-[var(--color-lime)]">{event.date}</span>
                        {event.priceLabel && (
                          <>
                            <span aria-hidden className="text-[var(--color-border-bright)]">·</span>
                            <span className={event.isFree ? "text-emerald-500" : "text-[var(--color-marigold)]"}>
                              {event.priceLabel}
                            </span>
                          </>
                        )}
                        <span aria-hidden className="text-[var(--color-border-bright)]">·</span>
                        <span className="text-[var(--color-text-faint)]">{formatTeamLabel(event)}</span>
                      </div>

                      <h3 className="mt-2 text-[19px] font-bold leading-snug line-clamp-2 group-hover:text-[var(--color-lime)] transition-colors">
                        {eventHref ? (
                          <Link href={eventHref} className="after:absolute after:inset-0 after:z-10">
                            {event.title}
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenDetails(event.id)}
                            className="text-left cursor-pointer after:absolute after:inset-0 after:z-10"
                          >
                            {event.title}
                          </button>
                        )}
                      </h3>

                      <p className="mt-1.5 flex items-center gap-1.5 text-[13.5px] font-medium text-[var(--color-text-main)] truncate">
                        <span className="truncate">{event.college}</span>
                        {event.verified && (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-500" aria-label="Verified organizer" />
                        )}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[12.5px] text-[var(--color-text-faint)] truncate">
                        <MapPin className="w-3 h-3 shrink-0" aria-hidden />
                        <span className="truncate">{event.venue}</span>
                      </p>

                      <div className="mt-auto pt-4 mt-4 border-t border-[var(--color-border)] flex items-center justify-between gap-3">
                        <span className={`text-[12.5px] font-semibold truncate ${seatTone}`}>{seatText}</span>
                        <EventActionPill event={event} soldOut={soldOut} onOpenRegister={onOpenRegister} />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        ) : (
          /* DAY-BY-DAY TIMELINE VIEW */
          <TimelineView
            events={events}
            isAuthenticated={isAuthenticated}
            onOpenDetails={onOpenDetails}
            onOpenRegister={onOpenRegister}
          />
        )}

        {/* Expand remaining spotlight events or jump to full directory */}
        <div
          className={`mt-6 flex flex-col sm:flex-row items-center justify-center gap-3 ${
            hiddenCount > 0 && viewMode === "grid" ? "" : "sm:hidden"
          }`}
        >
          {hiddenCount > 0 && viewMode === "grid" && (
            <button
              type="button"
              onClick={() => setShowAllEvents(true)}
              className="btn btn-glass !rounded-full !px-7 !py-3 !text-[14px] w-full sm:w-auto"
            >
              Show {hiddenCount} more {hiddenCount === 1 ? "event" : "events"}
            </button>
          )}
          <Link href={exploreAllHref} className="btn btn-glass !rounded-full !px-7 !py-3 !text-[14px] w-full sm:hidden">
            Browse all events <ArrowRight className="w-4 h-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}

function TimelineView({
  events,
  isAuthenticated,
  onOpenDetails,
  onOpenRegister,
}: {
  events: Event[];
  isAuthenticated: boolean;
  onOpenDetails: (eventId: string) => void;
  onOpenRegister: (eventId: string) => void;
}) {
  const listRef = useRef<HTMLOListElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const reduce = usePrefersReducedMotion();
  const days = groupByDay(events);

  useEffect(() => {
    if (reduce) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = listRef.current;
      const bar = barRef.current;
      if (!el || !bar) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const start = vh * 0.65;
      const end = vh * 0.6;
      const total = rect.height - (start - end);
      const raw = total > 0 ? (start - rect.top) / total : 0;
      const clamped = Math.max(0, Math.min(1, raw));
      bar.style.transform = `scaleY(${clamped})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [reduce]);

  return (
    <ol ref={listRef} className="relative mt-3">
      <div aria-hidden className="absolute left-[5px] md:left-[172px] top-[18px] bottom-[18px] w-px bg-[var(--color-border-bright)]">
        <div
          ref={barRef}
          className="absolute inset-0 origin-top bg-[var(--color-lime)] transition-transform duration-150 ease-out"
          style={{ transform: reduce ? "scaleY(1)" : "scaleY(0)" }}
        />
      </div>

      {days.map((day, dayIndex) => (
        <Day
          key={`${day.date}-${dayIndex}`}
          date={day.date}
          events={day.events}
          dayIndex={dayIndex}
          reduce={!!reduce}
          isAuthenticated={isAuthenticated}
          onOpenDetails={onOpenDetails}
          onOpenRegister={onOpenRegister}
        />
      ))}
    </ol>
  );
}

function Day({
  date,
  events,
  dayIndex,
  reduce,
  isAuthenticated,
  onOpenDetails,
  onOpenRegister,
}: {
  date: string;
  events: Event[];
  dayIndex: number;
  reduce: boolean;
  isAuthenticated: boolean;
  onOpenDetails: (eventId: string) => void;
  onOpenRegister: (eventId: string) => void;
}) {
  const { month, day } = splitDate(date);
  const ref = useRef<HTMLLIElement>(null);
  const [reached, setReached] = useState(false);

  useEffect(() => {
    if (reduce || reached) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setReached(true);
          obs.disconnect();
        }
      },
      { rootMargin: "0px 0px -40% 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [reduce, reached]);

  return (
    <li ref={ref} className="relative pl-7 md:pl-0 md:grid md:grid-cols-[132px_minmax(0,1fr)] md:gap-10 pb-10 last:pb-0">
      <span
        aria-hidden
        className={`absolute left-0 md:left-[167px] top-[14px] w-[11px] h-[11px] rounded-full ring-4 ring-[var(--color-background)] transition-all duration-500 ${
          reached || reduce ? "bg-[var(--color-lime)] scale-110" : "bg-[var(--color-border-bright)]"
        }`}
      />

      <div className="flex items-baseline gap-2 md:block md:text-right md:pt-1 mb-4 md:mb-0">
        <div className="text-[14px] font-semibold text-[var(--color-lime)]">{month}</div>
        <div className="font-anton text-[40px] md:text-[56px] leading-none tracking-tight">{day}</div>
      </div>

      <div className="md:pl-10 space-y-3 overflow-x-clip">
        {events.map((event) => {
          const eventHref = event.slug ? `/events/${event.slug}` : null;
          const rowInner = (
            <>
              <div className="relative shrink-0 w-[72px] h-[72px] sm:w-[88px] sm:h-[88px] rounded-xl overflow-hidden bg-[var(--color-bg-elevated)]">
                {event.img && (
                  <Image
                    src={event.img}
                    alt=""
                    fill
                    sizes="88px"
                    className="object-cover transition-transform duration-500 group-hover:scale-110"
                    aria-hidden
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
                  <span className="text-[var(--color-text-faint)]">{event.cat.charAt(0) + event.cat.slice(1).toLowerCase()}</span>
                  {event.priceLabel && (
                    <span className={`font-bold ${event.isFree ? "text-emerald-500" : "text-[var(--color-marigold)]"}`}>
                      · {event.priceLabel}
                    </span>
                  )}
                  <span className="text-[var(--color-text-faint)]">· {formatTeamLabel(event)}</span>
                </div>
                <h3 className="mt-0.5 text-[17px] sm:text-[19px] font-semibold leading-snug line-clamp-2 group-hover:text-[var(--color-lime)] transition-colors">
                  {event.title}
                </h3>
                <p className="mt-1 text-[14px] text-[var(--color-text-muted)] truncate">
                  <span className="font-medium text-[var(--color-text-main)]">{event.college}</span> · {event.venue}
                </p>
              </div>
            </>
          );

          return (
            <div
              key={event.id}
              className="group w-full flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 p-3 sm:p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] hover:border-[var(--color-lime)]/55 hover:bg-[var(--color-card-hover)] hover:-translate-y-0.5 hover:scale-[1.01] active:scale-[0.99] motion-reduce:transform-none hover:!shadow-[0_16px_36px_-14px_rgba(var(--lime-rgb),0.2),0_10px_24px_-14px_rgba(10,16,36,0.2)] transition-all duration-200"
              data-day={dayIndex}
            >
              {eventHref ? (
                <Link href={eventHref} className="flex items-center gap-4 min-w-0 flex-1">
                  {rowInner}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenDetails(event.id)}
                  className="flex items-center gap-4 min-w-0 flex-1 text-left cursor-pointer"
                >
                  {rowInner}
                </button>
              )}

              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
                <EventBookmarkControl event={event} isAuthenticated={isAuthenticated} variant="inline" />
                {eventHref ? (
                  <Link href={eventHref} className="btn btn-glass !py-2 !px-4 !text-[13.5px] flex-1 sm:flex-none touch-manipulation">
                    View
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenDetails(event.id)}
                    className="btn btn-glass !py-2 !px-4 !text-[13.5px] flex-1 sm:flex-none touch-manipulation"
                  >
                    View
                  </button>
                )}
                {event.isRegistered ? (
                  <Link
                    href="/dashboard/tickets"
                    className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-emerald-600 text-white text-[13.5px] font-bold hover:bg-emerald-700 transition-colors flex-1 sm:flex-none touch-manipulation"
                  >
                    Pass
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenRegister(event.id)}
                    className="btn btn-primary !py-2 !px-4 !text-[13.5px] flex-1 sm:flex-none touch-manipulation"
                  >
                    Register
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </li>
  );
}

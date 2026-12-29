"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
  Sparkles,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { SearchAutocomplete, HighlightMatch } from "@/components/shared/SearchAutocomplete";
import { authClient } from "@/lib/auth-client";
import type { PlatformSearchResponse } from "@/lib/search-index";
import type { EventRegistrationBadge } from "@/lib/search-engine";

interface SearchResultsClientProps {
  initialQuery: string;
  initialTab: "all" | "events" | "colleges";
  eventPage: number;
  collegePage: number;
  results: PlatformSearchResponse;
}

const EXAMPLE_QUERIES = [
  "Hackathon",
  "IIT Bombay",
  "Engineering colleges in Mumbai",
  "Cultural fest Pune",
  "Coding competitions",
  "Workshops",
];

const REG_BADGE_STYLES: Record<EventRegistrationBadge, { label: string; cls: string }> = {
  OPEN: {
    label: "Registration Open",
    cls: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  },
  EXTERNAL: {
    label: "External Registration",
    cls: "border-sky-500/30 bg-sky-500/10 text-sky-400",
  },
  FULL: {
    label: "Seats Full",
    cls: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  },
  CLOSED: {
    label: "Registration Closed",
    cls: "border-zinc-500/30 bg-zinc-500/10 text-zinc-400",
  },
  EXPIRED: {
    label: "EXPIRED",
    cls: "border-red-500/30 bg-red-500/10 text-red-400",
  },
};

function formatEventDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    });
  } catch {
    return "";
  }
}

export function SearchResultsClient({
  initialQuery,
  initialTab,
  eventPage,
  collegePage,
  results,
}: SearchResultsClientProps) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [queryInput, setQueryInput] = useState(initialQuery);

  const navigate = (opts: { q?: string; tab?: string; epage?: number; cpage?: number }) => {
    const sp = new URLSearchParams();
    const nextQ = (opts.q ?? initialQuery).trim();
    if (nextQ) sp.set("q", nextQ);
    const nextTab = opts.tab ?? initialTab;
    if (nextTab && nextTab !== "all") sp.set("tab", nextTab);
    if (opts.epage && opts.epage > 1) sp.set("epage", String(opts.epage));
    if (opts.cpage && opts.cpage > 1) sp.set("cpage", String(opts.cpage));
    router.push(`/search?${sp.toString()}`);
  };

  const handleLogout = async () => {
    await authClient.signOut();
    router.refresh();
  };

  const showEvents = initialTab === "all" || initialTab === "events";
  const showColleges = initialTab === "all" || initialTab === "colleges";

  const totalCombined = results.totalEvents + results.totalColleges;
  const eventTotalPages = Math.max(1, Math.ceil(results.totalEvents / 12));
  const collegeTotalPages = Math.max(1, Math.ceil(results.totalColleges / 12));

  const eventsSection = showEvents && results.events.length > 0 && (
    <section aria-label="Event results" className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Calendar className="w-5 h-5 text-[var(--color-lime)]" aria-hidden />
          <h2 className="font-anton text-2xl uppercase tracking-wide text-text-main">
            Events
          </h2>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-card border border-border text-text-muted tabular-nums">
            {results.totalEvents}
          </span>
        </div>
        {initialTab === "all" && results.totalEvents > results.events.length && (
          <button
            type="button"
            onClick={() => navigate({ tab: "events", epage: 1 })}
            className="text-sm font-semibold text-[var(--color-lime)] hover:underline cursor-pointer"
          >
            View all {results.totalEvents} events →
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {results.events.map((ev) => {
          const regBadge = REG_BADGE_STYLES[ev.registrationStatus];
          return (
            <Link
              key={ev.id}
              href={`/events/${ev.slug}`}
              className="group rounded-2xl border border-border bg-card hover:border-[var(--color-lime)]/50 transition-all overflow-hidden flex flex-col"
            >
              <div className="relative h-40 w-full bg-[var(--color-bg-elevated)] overflow-hidden">
                {ev.imageUrl ? (
                  <Image
                    src={ev.imageUrl}
                    alt={ev.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-text-faint">
                    <Calendar className="w-8 h-8" aria-hidden />
                  </div>
                )}
                <div className="absolute top-3 left-3 flex items-center gap-1.5">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-black/70 text-white backdrop-blur-sm">
                    {ev.categoryName}
                  </span>
                </div>
                <div className="absolute top-3 right-3">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border backdrop-blur-sm bg-black/70 ${regBadge.cls}`}
                  >
                    {regBadge.label}
                  </span>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="font-bold text-[16px] text-text-main leading-snug line-clamp-2 group-hover:text-[var(--color-lime)] transition-colors">
                    <HighlightMatch text={ev.title} query={initialQuery} />
                  </h3>
                  <p className="text-[13px] text-text-muted mt-1 truncate">
                    <HighlightMatch text={ev.collegeName} query={initialQuery} />
                  </p>
                </div>

                <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2 text-[12px] text-text-faint">
                  <span className="inline-flex items-center gap-1.5 shrink-0">
                    <Calendar className="w-3.5 h-3.5 text-[var(--color-lime)]" aria-hidden />
                    {formatEventDate(ev.date)}
                  </span>
                  <span className="inline-flex items-center gap-1 truncate">
                    <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden />
                    <span className="truncate">
                      <HighlightMatch text={ev.location} query={initialQuery} />
                    </span>
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {initialTab === "events" && eventTotalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            disabled={eventPage <= 1}
            onClick={() => navigate({ tab: "events", epage: eventPage - 1 })}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-border bg-card text-sm font-semibold disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Prev
          </button>
          <span className="text-sm text-text-muted px-2 tabular-nums">
            Page {eventPage} of {eventTotalPages}
          </span>
          <button
            type="button"
            disabled={eventPage >= eventTotalPages}
            onClick={() => navigate({ tab: "events", epage: eventPage + 1 })}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-border bg-card text-sm font-semibold disabled:opacity-40 cursor-pointer"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </section>
  );

  const collegesSection = showColleges && results.colleges.length > 0 && (
    <section aria-label="College results" className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Building2 className="w-5 h-5 text-[var(--color-lime)]" aria-hidden />
          <h2 className="font-anton text-2xl uppercase tracking-wide text-text-main">
            Colleges
          </h2>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-card border border-border text-text-muted tabular-nums">
            {results.totalColleges}
          </span>
        </div>
        {initialTab === "all" && results.totalColleges > results.colleges.length && (
          <button
            type="button"
            onClick={() => navigate({ tab: "colleges", cpage: 1 })}
            className="text-sm font-semibold text-[var(--color-lime)] hover:underline cursor-pointer"
          >
            View all {results.totalColleges} colleges →
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {results.colleges.map((col) => {
          const locationText =
            [col.city, col.state].filter(Boolean).join(", ") || col.area || "India";
          return (
            <Link
              key={col.slug}
              href={`/colleges/${col.slug}`}
              className="group rounded-2xl border border-border bg-card hover:border-[var(--color-lime)]/50 p-4 flex items-center gap-4 transition-all"
            >
              <div className="w-14 h-14 rounded-2xl bg-[var(--color-bg-elevated)] border border-border overflow-hidden shrink-0 flex items-center justify-center">
                {col.logo ? (
                  <Image
                    src={col.logo}
                    alt={col.name}
                    width={56}
                    height={56}
                    className="w-full h-full object-contain p-1.5"
                  />
                ) : (
                  <Building2 className="w-6 h-6 text-[var(--color-lime)]" aria-hidden />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-[15.5px] text-text-main leading-snug line-clamp-2 group-hover:text-[var(--color-lime)] transition-colors">
                  <HighlightMatch text={col.name} query={initialQuery} />
                </h3>
                <p className="text-[12.5px] text-text-muted mt-0.5 truncate">
                  <HighlightMatch text={locationText} query={initialQuery} />
                </p>
                <p className="text-[12px] text-[var(--color-lime)] font-semibold mt-1">
                  {col.activeEvents > 0
                    ? `${col.activeEvents} upcoming ${col.activeEvents === 1 ? "event" : "events"}`
                    : `${col.totalEvents} listed ${col.totalEvents === 1 ? "event" : "events"}`}
                </p>
              </div>

              <ArrowRight
                className="w-4 h-4 text-text-faint group-hover:text-[var(--color-lime)] shrink-0 transition-colors"
                aria-hidden
              />
            </Link>
          );
        })}
      </div>

      {initialTab === "colleges" && collegeTotalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            disabled={collegePage <= 1}
            onClick={() => navigate({ tab: "colleges", cpage: collegePage - 1 })}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-border bg-card text-sm font-semibold disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Prev
          </button>
          <span className="text-sm text-text-muted px-2 tabular-nums">
            Page {collegePage} of {collegeTotalPages}
          </span>
          <button
            type="button"
            disabled={collegePage >= collegeTotalPages}
            onClick={() => navigate({ tab: "colleges", cpage: collegePage + 1 })}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-border bg-card text-sm font-semibold disabled:opacity-40 cursor-pointer"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </section>
  );

  return (
    <div className="min-h-screen flex flex-col text-text-main">
      <Navbar isAuthenticated={!!session} onLogout={handleLogout} />

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-10 pt-28 pb-20 space-y-8">
        <div className="max-w-2xl space-y-4">
          <h1 className="font-anton text-3xl sm:text-4xl uppercase tracking-wide">
            Discover Events &amp; Colleges
          </h1>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigate({ q: queryInput, tab: "all", epage: 1, cpage: 1 });
            }}
            role="search"
          >
            <SearchAutocomplete
              value={queryInput}
              onChange={setQueryInput}
              onSubmitSearch={(q) => navigate({ q, tab: "all", epage: 1, cpage: 1 })}
              placeholder="Search events, colleges, cities, or abbreviations (e.g. IITB, SPIT Hackathon)..."
              rightSlot={
                <button
                  type="submit"
                  className="w-9 h-9 sm:w-auto sm:h-10 sm:px-5 rounded-full bg-[var(--color-lime)] text-white flex items-center justify-center gap-1.5 font-bold text-[13.5px] shrink-0 hover:bg-[#CF1D29] transition-colors cursor-pointer"
                >
                  <Search className="w-4 h-4 sm:hidden" aria-hidden />
                  <span className="hidden sm:inline">Search</span>
                </button>
              }
            />
          </form>
        </div>

        {!initialQuery ? (
          <div className="rounded-3xl border border-border bg-card p-6 sm:p-10 space-y-5">
            <div className="flex items-center gap-2 text-text-main font-semibold">
              <Sparkles className="w-4 h-4 text-[var(--color-lime)]" aria-hidden />
              Try searching for
            </div>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_QUERIES.map((ex) => (
                <Link
                  key={ex}
                  href={`/search?q=${encodeURIComponent(ex)}`}
                  className="px-3.5 py-2 rounded-full text-sm font-medium bg-[var(--color-bg-elevated)] border border-border text-text-muted hover:text-text-main hover:border-[var(--color-lime)] transition-colors"
                >
                  {ex}
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Tabs + Result count */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
              <div className="flex items-center gap-2 overflow-x-auto">
                {[
                  { key: "all", label: `All (${totalCombined})` },
                  { key: "events", label: `Events (${results.totalEvents})` },
                  { key: "colleges", label: `Colleges (${results.totalColleges})` },
                ].map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => navigate({ tab: t.key, epage: 1, cpage: 1 })}
                    className={`px-4 py-2 rounded-full text-sm font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
                      initialTab === t.key
                        ? "bg-[var(--color-lime)] border-transparent text-white"
                        : "border-border text-text-muted hover:text-text-main hover:bg-card"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <p className="text-sm text-text-muted">
                Showing results for <strong className="text-text-main">&ldquo;{initialQuery}&rdquo;</strong>
              </p>
            </div>

            {totalCombined === 0 ? (
              <div className="rounded-3xl border border-dashed border-border bg-card p-10 text-center space-y-3">
                <Search className="w-10 h-10 mx-auto text-text-faint" aria-hidden />
                <h2 className="text-lg font-bold text-text-main">No matching events or colleges</h2>
                <p className="text-sm text-text-muted max-w-md mx-auto">
                  Try a shorter keyword, a college abbreviation (like IIT Bombay, TCET, NMIMS), or browse all{" "}
                  <Link href="/events" className="text-[var(--color-lime)] hover:underline">
                    events
                  </Link>{" "}
                  and{" "}
                  <Link href="/colleges" className="text-[var(--color-lime)] hover:underline">
                    colleges
                  </Link>
                  .
                </p>
              </div>
            ) : (
              <div className="space-y-12">
                {results.primaryCategory === "colleges" ? (
                  <>
                    {collegesSection}
                    {eventsSection}
                  </>
                ) : (
                  <>
                    {eventsSection}
                    {collegesSection}
                  </>
                )}
              </div>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}

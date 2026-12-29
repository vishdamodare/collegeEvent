"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Calendar,
  Loader2,
  MapPin,
  Search,
  Tag,
  X,
} from "lucide-react";
import type { PlatformSearchResponse } from "@/lib/search-index";

interface SearchAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onSubmitSearch?: (query: string) => void;
  placeholder?: string;
  inputId?: string;
  ariaLabel?: string;
  rightSlot?: React.ReactNode;
  className?: string;
}

type FlatSuggestion =
  | { kind: "event"; href: string; label: string }
  | { kind: "college"; href: string; label: string };

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Highlight any query tokens inside a suggestion label. */
export function HighlightMatch({ text, query }: { text: string; query: string }) {
  const tokens = query
    .trim()
    .split(/\s+/)
    .map((t) => t.replace(/[^\p{L}\p{N}]/gu, ""))
    .filter((t) => t.length >= 2);

  if (tokens.length === 0) return <>{text}</>;

  const pattern = new RegExp(`(${tokens.map(escapeRegExp).join("|")})`, "gi");
  const parts = text.split(pattern);

  return (
    <>
      {parts.map((part, i) => {
        const isMatch = tokens.some((t) => part.toLowerCase() === t.toLowerCase());
        return isMatch ? (
          <mark
            key={i}
            className="bg-[var(--color-lime)]/20 text-[var(--color-lime)] font-bold rounded px-0.5"
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        );
      })}
    </>
  );
}

function formatShortDate(iso: string) {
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

export function SearchAutocomplete({
  value,
  onChange,
  onSubmitSearch,
  placeholder = "Search fests, hackathons, colleges...",
  inputId,
  ariaLabel = "Search events and colleges",
  rightSlot,
  className = "",
}: SearchAutocompleteProps) {
  const router = useRouter();
  const autoId = useId();
  const resolvedId = inputId ?? `search-input-${autoId}`;
  const listboxId = `search-listbox-${autoId}`;

  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [resultState, setResultState] = useState<{
    query: string;
    data: PlatformSearchResponse | null;
  }>({ query: "", data: null });
  const [activeIndex, setActiveIndex] = useState(-1);

  const trimmedValue = value.trim();
  const loading = Boolean(trimmedValue) && resultState.query !== trimmedValue;
  const data = trimmedValue ? resultState.data : null;

  useEffect(() => {
    if (!trimmedValue) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmedValue)}&mode=suggest`,
          { signal: controller.signal },
        );
        if (!res.ok) throw new Error("Search request failed");
        const json = (await res.json()) as PlatformSearchResponse;
        setResultState({ query: trimmedValue, data: json });
        setActiveIndex(-1);
      } catch (err) {
        if ((err as { name?: string }).name !== "AbortError") {
          setResultState({ query: trimmedValue, data: null });
        }
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmedValue]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const flatItems = useMemo<FlatSuggestion[]>(() => {
    if (!data) return [];
    const evs: FlatSuggestion[] = data.events.map((e) => ({
      kind: "event",
      href: `/events/${e.slug}`,
      label: e.title,
    }));
    const cols: FlatSuggestion[] = data.colleges.map((c) => ({
      kind: "college",
      href: `/colleges/${c.slug}`,
      label: c.name,
    }));
    return data.primaryCategory === "colleges" ? [...cols, ...evs] : [...evs, ...cols];
  }, [data]);

  const submitFullSearch = (q: string) => {
    const trimmed = q.trim();
    setOpen(false);
    if (!trimmed) return;
    if (onSubmitSearch) {
      onSubmitSearch(trimmed);
    } else {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      if (!open) setOpen(true);
      if (flatItems.length === 0) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatItems.length);
    } else if (e.key === "ArrowUp") {
      if (flatItems.length === 0) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? flatItems.length - 1 : prev - 1));
    } else if (e.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
    } else if (e.key === "Enter") {
      if (open && activeIndex >= 0 && flatItems[activeIndex]) {
        e.preventDefault();
        setOpen(false);
        router.push(flatItems[activeIndex].href);
      } else {
        e.preventDefault();
        submitFullSearch(value);
      }
    }
  };

  const showDropdown = open && value.trim().length > 0;
  const hasAnyResults =
    !!data &&
    (data.events.length > 0 ||
      data.colleges.length > 0 ||
      data.suggestions.categories.length > 0 ||
      data.suggestions.locations.length > 0);

  const renderEventsSection = (offset: number) => {
    if (!data || data.events.length === 0) return null;
    return (
      <div className="py-1.5">
        <div className="px-3.5 py-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-faint)]">
          <span>Events ({data.totalEvents})</span>
          {data.totalEvents > data.events.length && (
            <Link
              href={`/search?q=${encodeURIComponent(value.trim())}&tab=events`}
              onClick={() => setOpen(false)}
              className="text-[var(--color-lime)] hover:underline normal-case font-semibold"
            >
              See all
            </Link>
          )}
        </div>
        {data.events.map((ev, idx) => {
          const itemIndex = offset + idx;
          const isActive = itemIndex === activeIndex;
          return (
            <Link
              key={ev.id}
              id={`${listboxId}-item-${itemIndex}`}
              role="option"
              aria-selected={isActive}
              href={`/events/${ev.slug}`}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 transition-colors touch-manipulation ${
                isActive
                  ? "bg-[var(--color-card-hover)]"
                  : "hover:bg-[var(--color-card-hover)]"
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] overflow-hidden shrink-0 flex items-center justify-center">
                {ev.imageUrl ? (
                  <Image
                    src={ev.imageUrl}
                    alt=""
                    width={40}
                    height={40}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Calendar className="w-4 h-4 text-[var(--color-lime)]" aria-hidden />
                )}
              </div>
              <div className="min-w-0 flex-1 text-left">
                <div className="flex items-center gap-2">
                  <p className="text-[13.5px] font-semibold text-[var(--color-text-main)] truncate">
                    <HighlightMatch text={ev.title} query={value} />
                  </p>
                  {ev.isExpired && (
                    <span className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-500/15 text-amber-400 border border-amber-500/30">
                      Expired
                    </span>
                  )}
                </div>
                <p className="text-[12px] text-[var(--color-text-muted)] truncate">
                  <HighlightMatch text={ev.collegeName} query={value} /> · {formatShortDate(ev.date)}
                </p>
              </div>
              <span className="shrink-0 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[var(--color-text-muted)]">
                Event
              </span>
            </Link>
          );
        })}
      </div>
    );
  };

  const renderCollegesSection = (offset: number) => {
    if (!data || data.colleges.length === 0) return null;
    return (
      <div className="py-1.5">
        <div className="px-3.5 py-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-faint)]">
          <span>Colleges ({data.totalColleges})</span>
          {data.totalColleges > data.colleges.length && (
            <Link
              href={`/search?q=${encodeURIComponent(value.trim())}&tab=colleges`}
              onClick={() => setOpen(false)}
              className="text-[var(--color-lime)] hover:underline normal-case font-semibold"
            >
              See all
            </Link>
          )}
        </div>
        {data.colleges.map((col, idx) => {
          const itemIndex = offset + idx;
          const isActive = itemIndex === activeIndex;
          const loc = [col.city, col.state].filter(Boolean).join(", ") || col.area;
          return (
            <Link
              key={col.slug}
              id={`${listboxId}-item-${itemIndex}`}
              role="option"
              aria-selected={isActive}
              href={`/colleges/${col.slug}`}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 transition-colors touch-manipulation ${
                isActive
                  ? "bg-[var(--color-card-hover)]"
                  : "hover:bg-[var(--color-card-hover)]"
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] overflow-hidden shrink-0 flex items-center justify-center">
                {col.logo ? (
                  <Image
                    src={col.logo}
                    alt=""
                    width={40}
                    height={40}
                    className="w-full h-full object-contain p-1"
                  />
                ) : (
                  <Building2 className="w-4 h-4 text-[var(--color-lime)]" aria-hidden />
                )}
              </div>
              <div className="min-w-0 flex-1 text-left">
                <p className="text-[13.5px] font-semibold text-[var(--color-text-main)] truncate">
                  <HighlightMatch text={col.name} query={value} />
                </p>
                <p className="text-[12px] text-[var(--color-text-muted)] truncate">
                  {loc ? (
                    <>
                      <HighlightMatch text={loc} query={value} /> ·{" "}
                    </>
                  ) : null}
                  {col.activeEvents > 0
                    ? `${col.activeEvents} upcoming ${col.activeEvents === 1 ? "event" : "events"}`
                    : `${col.totalEvents} ${col.totalEvents === 1 ? "event" : "events"}`}
                </p>
              </div>
              <span className="shrink-0 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[var(--color-lime)]/15 border border-[var(--color-lime)]/30 text-[var(--color-lime)]">
                College
              </span>
            </Link>
          );
        })}
      </div>
    );
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative flex items-center h-[48px] sm:h-[52px] rounded-full border border-[var(--color-border-bright)] bg-[var(--search-surface)] pl-4 pr-1.5 shadow-[0_6px_24px_-10px_rgba(0,0,0,0.22)] focus-within:border-[var(--color-lime)] focus-within:ring-2 focus-within:ring-[var(--color-lime)]/20 transition-all overflow-hidden">
        <Search className="w-[18px] h-[18px] text-[var(--color-text-faint)] shrink-0 pointer-events-none" aria-hidden />
        <label htmlFor={resolvedId} className="sr-only">
          {ariaLabel}
        </label>
        <input
          id={resolvedId}
          type="search"
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-activedescendant={activeIndex >= 0 ? `${listboxId}-item-${activeIndex}` : undefined}
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="input-seamless w-full bg-transparent px-3 py-2 text-[16px] sm:text-[15px] text-[var(--color-text-main)] placeholder:text-[var(--color-text-faint)] focus:outline-none min-w-0 rounded-full"
        />
        {loading && (
          <Loader2 className="w-4 h-4 animate-spin text-[var(--color-text-faint)] shrink-0 mr-1" aria-hidden />
        )}
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange("");
              setResultState({ query: "", data: null });
              setActiveIndex(-1);
            }}
            aria-label="Clear search"
            className="p-2 rounded-full text-[var(--color-text-faint)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)] transition-colors cursor-pointer shrink-0 mr-1"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        {rightSlot}
      </div>

      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Search suggestions"
          className="absolute left-0 right-0 top-[calc(100%+8px)] z-[999] rounded-2xl border border-[var(--color-border-bright)] bg-[var(--search-surface)] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.65)] overflow-hidden max-h-[min(440px,60vh)] overflow-y-auto divide-y divide-[var(--color-border)]"
        >
          {loading && !data ? (
            <div className="px-4 py-6 text-center text-[13px] text-[var(--color-text-muted)]">
              Searching events and colleges...
            </div>
          ) : !hasAnyResults ? (
            <div className="px-4 py-6 text-center space-y-1">
              <p className="text-[13.5px] font-semibold text-[var(--color-text-main)]">
                No instant matches for &ldquo;{value.trim()}&rdquo;
              </p>
              <p className="text-[12px] text-[var(--color-text-muted)]">
                Press Enter to run a full search or try a college abbreviation or event type.
              </p>
            </div>
          ) : (
            <>
              {data?.primaryCategory === "colleges" ? (
                <>
                  {renderCollegesSection(0)}
                  {renderEventsSection(data.colleges.length)}
                </>
              ) : (
                <>
                  {renderEventsSection(0)}
                  {renderCollegesSection(data?.events.length ?? 0)}
                </>
              )}

              {(data.suggestions.categories.length > 0 || data.suggestions.locations.length > 0) && (
                <div className="px-3.5 py-2.5 flex flex-wrap items-center gap-2 bg-[var(--color-bg-elevated)]/60">
                  {data.suggestions.categories.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/events?category=${encodeURIComponent(cat.slug)}`}
                      onClick={() => setOpen(false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-lime)] hover:text-[var(--color-text-main)] transition-colors"
                    >
                      <Tag className="w-3 h-3 text-[var(--color-lime)]" aria-hidden />
                      {cat.name}
                    </Link>
                  ))}
                  {data.suggestions.locations.map((loc) => (
                    <Link
                      key={loc}
                      href={`/search?q=${encodeURIComponent(loc)}`}
                      onClick={() => setOpen(false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-lime)] hover:text-[var(--color-text-main)] transition-colors"
                    >
                      <MapPin className="w-3 h-3 text-[var(--color-lime)]" aria-hidden />
                      {loc}
                    </Link>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => submitFullSearch(value)}
                className="w-full px-4 py-2.5 flex items-center justify-between text-[12.5px] font-semibold text-[var(--color-lime)] bg-[var(--color-bg-elevated)] hover:bg-[var(--color-card-hover)] transition-colors cursor-pointer"
              >
                <span>View all results for &ldquo;{value.trim()}&rdquo;</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

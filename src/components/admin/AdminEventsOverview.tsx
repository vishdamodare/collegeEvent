"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpDown, ExternalLink, MousePointerClick, Pencil, ScanLine, Users } from "lucide-react";
import { capText } from "@/lib/event-flags";

export interface AdminEventRow {
  id: string;
  title: string;
  slug: string;
  dateISO: string;
  status: string;
  capacity: number;
  registrations: number;
  checkedIn: number;
  clickCount: number;
}

type StatusFilter = "ALL" | "PUBLISHED" | "DRAFT";
type SortKey = "date_asc" | "date_desc" | "registrations" | "clicks" | "checkin_rate";

export function AdminEventsOverview({
  events,
  canCheckIn,
  canEdit,
}: {
  events: AdminEventRow[];
  canCheckIn: boolean;
  canEdit: boolean;
}) {
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [sortBy, setSortBy] = useState<SortKey>("date_asc");

  const rows = useMemo(() => {
    const filtered = events.filter((e) => (filter === "ALL" ? true : e.status === filter));
    return [...filtered].sort((a, b) => {
      if (sortBy === "date_asc") return +new Date(a.dateISO) - +new Date(b.dateISO);
      if (sortBy === "date_desc") return +new Date(b.dateISO) - +new Date(a.dateISO);
      if (sortBy === "registrations") return b.registrations - a.registrations;
      if (sortBy === "clicks") return b.clickCount - a.clickCount;
      const rateA = a.registrations > 0 ? a.checkedIn / a.registrations : -1;
      const rateB = b.registrations > 0 ? b.checkedIn / b.registrations : -1;
      return rateB - rateA;
    });
  }, [events, filter, sortBy]);

  if (events.length === 0) return null;

  return (
    <section className="rounded-2xl bg-[var(--desk-raised)] border border-[var(--desk-line)] overflow-hidden">
      <div className="px-4 sm:px-6 pt-4 sm:pt-5 pb-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--desk-line)]">
        <div>
          <h2 className="text-[15.5px] sm:text-[16px] font-semibold text-[var(--ink)]">
            Event performance &amp; sorting
          </h2>
          <p className="text-[12.5px] text-[var(--ink-3)] mt-0.5">
            Compare registrations, check-ins, and clicks across your events
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div role="tablist" aria-label="Filter events" className="inline-flex rounded-xl border border-[var(--desk-line)] bg-[var(--desk-inset)] p-0.5 text-[12px] font-semibold">
            {(
              [
                ["ALL", "All"],
                ["PUBLISHED", "Live"],
                ["DRAFT", "Drafts"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={filter === k}
                onClick={() => setFilter(k)}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  filter === k ? "bg-[var(--desk-raised)] text-[var(--ink)] shadow-sm" : "text-[var(--ink-3)] hover:text-[var(--ink)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--desk-line)] bg-[var(--desk-inset)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--ink-2)]">
            <ArrowUpDown className="w-3.5 h-3.5 text-[var(--ink-3)]" aria-hidden />
            <select
              aria-label="Sort events"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="bg-transparent text-[var(--ink)] outline-none cursor-pointer"
            >
              <option value="date_asc">Date: Soonest</option>
              <option value="date_desc">Date: Latest</option>
              <option value="registrations">Most Registrations</option>
              <option value="clicks">Most Clicks</option>
              <option value="checkin_rate">Highest Check-in %</option>
            </select>
          </label>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="px-6 py-8 text-center text-[13px] text-[var(--ink-3)]">
          No events match this filter.
        </p>
      ) : (
        <div className="divide-y divide-[var(--desk-line)]">
          {rows.map((ev) => {
            const checkInPct = ev.registrations > 0 ? Math.round((ev.checkedIn / ev.registrations) * 100) : 0;
            const dateStr = new Date(ev.dateISO).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
              timeZone: "Asia/Kolkata",
            });
            return (
              <div
                key={ev.id}
                className="px-4 sm:px-6 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-[var(--desk-overlay)]/50 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link href={`/admin/events/${ev.id}`} className="text-[14px] font-semibold text-[var(--ink)] hover:text-[var(--color-lime)] truncate">
                      {ev.title}
                    </Link>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider ${
                        ev.status === "PUBLISHED"
                          ? "bg-emerald-500/12 text-emerald-400 border border-emerald-500/25"
                          : "bg-[var(--desk-inset)] text-[var(--ink-3)] border border-[var(--desk-line)]"
                      }`}
                    >
                      {ev.status === "PUBLISHED" ? "Live" : ev.status}
                    </span>
                  </div>
                  <p className="text-[12px] text-[var(--ink-3)] mt-0.5">{dateStr}</p>
                </div>

                <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-[12.5px]">
                  <div className="min-w-[82px]">
                    <span className="text-[11px] text-[var(--ink-3)] block">Registrations</span>
                    <span className="font-bold text-[var(--ink)] tabular-nums inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[var(--color-lime)]" aria-hidden />
                      {ev.registrations} / {capText(ev.capacity)}
                    </span>
                  </div>

                  <div className="min-w-[78px]">
                    <span className="text-[11px] text-[var(--ink-3)] block">Checked in</span>
                    <span className="font-bold text-[var(--ink)] tabular-nums">
                      {ev.checkedIn} ({checkInPct}%)
                    </span>
                  </div>

                  <div className="min-w-[60px]">
                    <span className="text-[11px] text-[var(--ink-3)] block">Clicks</span>
                    <span className="font-bold text-[var(--ink)] tabular-nums inline-flex items-center gap-1">
                      <MousePointerClick className="w-3.5 h-3.5 text-[var(--ink-3)]" aria-hidden />
                      {ev.clickCount}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 ml-auto md:ml-0">
                    {canCheckIn && ev.status === "PUBLISHED" && (
                      <Link
                        href={`/admin/check-in?eventId=${ev.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--color-lime)]/12 border border-[var(--color-lime)]/30 text-[var(--color-lime)] text-[11.5px] font-bold hover:brightness-110 transition-all"
                      >
                        <ScanLine className="w-3.5 h-3.5" aria-hidden /> Check-in
                      </Link>
                    )}
                    {canEdit && (
                      <Link
                        href={`/admin/events/${ev.id}/edit`}
                        aria-label={`Edit ${ev.title}`}
                        className="p-1.5 rounded-lg border border-[var(--desk-line)] text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--desk-overlay)] transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Link>
                    )}
                    <Link
                      href={`/events/${ev.slug}`}
                      target="_blank"
                      aria-label={`View ${ev.title}`}
                      className="p-1.5 rounded-lg border border-[var(--desk-line)] text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--desk-overlay)] transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

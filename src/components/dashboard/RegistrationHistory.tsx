"use client";

import Link from "next/link";
import { format } from "date-fns";
import { Calendar, QrCode, ClipboardList, ArrowRight, Bookmark } from "lucide-react";
import { RegistrationStatusBadge } from "@/components/shared/RegistrationStatusBadge";

interface RegistrationHistoryProps {
  savedCount?: number;
  registrations: Array<{
    id: string;
    status: string;
    registeredAt: Date | string;
    event: {
      title: string;
      slug: string;
      date: Date | string;
    };
    ticket: {
      id: string;
      ticketNumber: string;
    } | null;
  }>;
}

export function RegistrationHistory({
  savedCount = 0,
  registrations,
}: RegistrationHistoryProps) {
  const now = new Date();

  const upcoming = registrations.filter(
    (r) => r.status !== "CANCELLED" && new Date(r.event.date) >= now
  ).length;
  const completed = registrations.filter(
    (r) => r.status !== "CANCELLED" && new Date(r.event.date) < now
  ).length;

  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-5">
      <div className="flex items-start justify-between gap-2 border-b border-border/70 pb-4">
        <div>
          <h2 className="text-[16px] font-bold font-[family-name:var(--font-archivo)] text-text-main flex items-center gap-2">
            <ClipboardList className="w-4.5 h-4.5 text-[var(--color-lime)]" />
            Activity &amp; Tickets
          </h2>
          <p className="text-xs text-text-faint mt-0.5">
            Your event bookings and instant QR passes.
          </p>
        </div>
        {registrations.length > 0 && (
          <Link
            href="/dashboard/tickets"
            className="text-xs font-semibold text-[var(--color-lime)] hover:underline shrink-0"
          >
            All tickets
          </Link>
        )}
      </div>

      {/* Activity KPIs */}
      <div className="grid grid-cols-3 gap-2.5">
        <Link
          href="/dashboard/events"
          className="rounded-xl border border-border bg-bg-elevated p-3 hover:border-border-bright transition-colors"
        >
          <span className="text-[10px] uppercase font-bold tracking-wider text-text-faint block">
            Upcoming
          </span>
          <span className="text-xl font-bold text-text-main mt-1 block tabular-nums">
            {upcoming}
          </span>
        </Link>

        <Link
          href="/dashboard/events"
          className="rounded-xl border border-border bg-bg-elevated p-3 hover:border-border-bright transition-colors"
        >
          <span className="text-[10px] uppercase font-bold tracking-wider text-text-faint block">
            Attended
          </span>
          <span className="text-xl font-bold text-text-main mt-1 block tabular-nums">
            {completed}
          </span>
        </Link>

        <Link
          href="/dashboard/saved"
          className="rounded-xl border border-border bg-bg-elevated p-3 hover:border-border-bright transition-colors"
        >
          <span className="text-[10px] uppercase font-bold tracking-wider text-text-faint flex items-center gap-1">
            <Bookmark className="w-2.5 h-2.5" /> Saved
          </span>
          <span className="text-xl font-bold text-text-main mt-1 block tabular-nums">
            {savedCount}
          </span>
        </Link>
      </div>

      {/* Recent Bookings */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] uppercase font-bold tracking-wider text-text-faint">
            Recent Passes
          </h3>
          {registrations.length > 4 && (
            <Link
              href="/dashboard/events"
              className="text-[11.5px] font-semibold text-[var(--color-lime)] hover:underline inline-flex items-center gap-1"
            >
              See all ({registrations.length}) <ArrowRight className="w-3 h-3" />
            </Link>
          )}
        </div>

        {registrations.length === 0 ? (
          <div className="text-center p-6 border border-dashed border-border rounded-2xl text-text-faint space-y-2.5 bg-bg-elevated/50">
            <Calendar className="w-8 h-8 mx-auto text-text-faint opacity-60" />
            <p className="text-xs text-text-muted">No event registrations yet.</p>
            <Link
              href="/events"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-lime)] px-3.5 py-2 text-xs font-bold text-[#0B0B08] hover:brightness-95 transition"
            >
              Explore events <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="space-y-2.5">
            {registrations.slice(0, 4).map((reg) => {
              const eDate = new Date(reg.event.date);
              return (
                <div
                  key={reg.id}
                  className="bg-bg-elevated border border-border p-3.5 rounded-xl hover:border-border-bright transition-colors space-y-2.5"
                >
                  <div className="flex justify-between items-start gap-2">
                    <Link
                      href={`/events/${reg.event.slug}`}
                      className="text-[13px] font-semibold text-text-main hover:text-[var(--color-lime)] transition-colors line-clamp-2 flex-1 leading-snug"
                    >
                      {reg.event.title}
                    </Link>
                    <RegistrationStatusBadge status={reg.status} />
                  </div>

                  <div className="flex items-center justify-between text-[11.5px] text-text-faint">
                    <span>{format(eDate, "EEE, MMM d, yyyy")}</span>
                    {reg.ticket && reg.status !== "CANCELLED" && (
                      <Link
                        href={`/dashboard/tickets/${reg.ticket.id}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--color-lime)] text-[#0B0B08] font-bold hover:brightness-95 transition text-[11px]"
                      >
                        <QrCode className="w-3 h-3" />
                        Open QR
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

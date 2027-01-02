"use client";

import Link from "next/link";
import { formatEventDateLong } from "@/lib/date-ist";
import { ArrowRight, CalendarOff, Compass, MapPin, QrCode, Search, Sparkles } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { EventGridCard } from "@/components/events/EventGridCard";
import { SnowCap, SantaHat } from "@/components/shared/ChristmasIcons";
import { NewYearSparkBadge } from "@/components/shared/NewYearIcons";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { useNewYearState } from "@/lib/use-new-year-state";

export interface SimilarEventItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  date: Date;
  location: string;
  capacity: number;
  status: string;
  hideSeats?: boolean;
  category: { id: string; name: string; slug: string; color: string | null };
  images: Array<{ url: string }>;
  organizer: { id: string; name: string; image: string | null };
  _count: { registrations: number; savedBy: number };
}

interface ExpiredEventViewProps {
  event?: {
    title: string;
    date: Date;
    location: string;
    college?: string | null;
    categoryName: string;
    categorySlug: string;
    status: string;
  };
  isRegistered?: boolean;
  similarEvents: SimilarEventItem[];
}

export function ExpiredEventView({ event, isRegistered = false, similarEvents }: ExpiredEventViewProps) {
  const { unlocked: isNewYear } = useNewYearState();
  const categoryHref = event?.categorySlug ? `/events?category=${event.categorySlug}` : "/events";
  const formattedDate = event ? formatEventDateLong(event.date) : "";
  const isCancelled = event?.status === "CANCELLED";

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-background)] text-[var(--color-text-main)]">
      <Navbar />

      <main className="flex-1 pt-[96px] sm:pt-[124px] pb-16 sm:pb-24">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-10">
          {/* Expired / Unavailable Hero Card */}
          <section className="relative overflow-hidden rounded-3xl border border-[var(--color-border-bright)] bg-[var(--color-card)] px-5 py-8 sm:px-10 sm:py-12 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.4)]">
            {!isNewYear && <SnowCap className="absolute top-0 inset-x-0 z-[3]" />}
            <div
              aria-hidden="true"
              className={
                isNewYear
                  ? "pointer-events-none absolute inset-0 bg-[radial-gradient(50%_70%_at_15%_10%,rgba(229,193,88,0.12),transparent_70%),radial-gradient(50%_70%_at_90%_90%,rgba(139,92,246,0.09),transparent_70%)]"
                  : "pointer-events-none absolute inset-0 bg-[radial-gradient(50%_70%_at_15%_10%,rgba(230,41,53,0.12),transparent_70%),radial-gradient(50%_70%_at_90%_90%,rgba(214,184,117,0.10),transparent_70%)]"
              }
            />

            <div className="relative z-[1] max-w-[720px]">
              <div className="flex flex-wrap items-center gap-2.5 mb-5">
                <StatusBadge status={isCancelled ? "CANCELLED" : "EXPIRED"} size="md" />
                {event && (
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-muted)]">
                    <CalendarOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    {formattedDate}
                  </span>
                )}
              </div>

              <h1 className="text-[28px] sm:text-[42px] font-bold leading-[1.12] tracking-[-0.02em]">
                <span className="relative inline-block">
                  {isNewYear ? (
                    <NewYearSparkBadge className="w-4 h-4 absolute -top-2 -right-5" />
                  ) : (
                    <SantaHat className="w-6 h-5 sm:w-7 sm:h-5 absolute -top-3.5 -left-2.5 sm:-top-4 sm:-left-3 -rotate-12" />
                  )}
                  {isCancelled ? "This event has been cancelled." : event ? "This event has ended." : "This event is no longer live."}
                </span>
              </h1>

              {event ? (
                <div className="mt-4 space-y-2">
                  <p className="text-[16px] sm:text-[18px] font-semibold text-[var(--color-text-main)]">
                    {event.title}
                  </p>
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] sm:text-[14.5px] text-[var(--color-text-muted)]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[var(--color-lime)] shrink-0" aria-hidden="true" />
                      {event.college ? `${event.college} · ${event.location}` : event.location}
                    </span>
                  </p>
                  <p className="pt-1 text-[14.5px] sm:text-[15.5px] text-[var(--color-text-muted)] leading-relaxed">
                    {isCancelled
                      ? "This event was cancelled by the organiser. Registration is closed."
                      : `This event took place on ${formattedDate}. The event information is available for reference and registration is closed.`}
                  </p>
                </div>
              ) : (
                <p className="mt-3 text-[15px] sm:text-[16.5px] text-[var(--color-text-muted)] leading-relaxed">
                  This event may have expired, passed its date, or been removed by the organizer. Check out live upcoming fests, hackathons, and competitions below.
                </p>
              )}

              <div className="mt-7 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
                {isRegistered && (
                  <Link
                    href="/dashboard/tickets"
                    className="btn !rounded-full bg-emerald-600 text-white hover:bg-emerald-700 !px-6 !py-3 !text-[14.5px] font-bold inline-flex items-center justify-center gap-2"
                  >
                    <QrCode className="w-4 h-4" aria-hidden="true" />
                    View your pass
                  </Link>
                )}

                <Link
                  href={categoryHref}
                  className="btn btn-primary !rounded-full !px-6 !py-3 !text-[14.5px] inline-flex items-center justify-center gap-2"
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                  {event ? `Find similar ${event.categoryName} events` : "Browse live events"}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>

                <Link
                  href="/events"
                  className="btn btn-glass !rounded-full !px-6 !py-3 !text-[14.5px] inline-flex items-center justify-center gap-2"
                >
                  <Compass className="w-4 h-4" aria-hidden="true" />
                  All upcoming events
                </Link>
              </div>
            </div>
          </section>

          {/* Similar / Live Upcoming Events Grid */}
          {similarEvents.length > 0 && (
            <section className="mt-12 sm:mt-16">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-[var(--color-lime)] mb-1">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    Live &amp; Upcoming
                  </span>
                  <h2 className="text-[22px] sm:text-[30px] font-bold tracking-tight">
                    {event ? `Similar ${event.categoryName} & live events` : "Events happening soon"}
                  </h2>
                </div>
                <Link
                  href={categoryHref}
                  className="text-[14px] font-semibold text-[var(--color-lime)] hover:underline underline-offset-4 inline-flex items-center gap-1 shrink-0"
                >
                  Explore more <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {similarEvents.map((item, idx) => (
                  <EventGridCard
                    key={item.id}
                    id={item.id}
                    slug={item.slug}
                    title={item.title}
                    description={item.description}
                    date={item.date}
                    location={item.location}
                    capacity={item.capacity}
                    status={item.status}
                    categoryName={item.category.name}
                    categoryColor={item.category.color}
                    imageUrl={item.images[0]?.url}
                    organizerName={item.organizer.name}
                    registrationCount={item._count.registrations}
                    hideSeats={item.hideSeats}
                    savedCount={item._count.savedBy}
                    index={idx}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { ArrowLeft, X } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { EventGridCard } from "@/components/events/EventGridCard";
import { ScrollStackGrid } from "@/components/shared/ScrollStackGrid";
import { SearchBar } from "@/components/shared/SearchBar";
import { Pagination } from "@/components/shared/Pagination";
import { EmptyState } from "@/components/shared/EmptyState";
import { authClient } from "@/lib/auth-client";

const ARCHIVE_TYPES = [
  { label: "All Past Events", value: "all" },
  { label: "Past Workshops", value: "workshops" },
  { label: "Past Hackathons", value: "hackathons" },
  { label: "Past Conferences", value: "conferences" },
  { label: "Past Competitions", value: "competitions" },
];

interface PastEventsClientProps {
  events: Array<{
    id: string;
    slug: string;
    title: string;
    description: string;
    date: Date;
    location: string;
    capacity: number;
    status: string;
    hideSeats?: boolean;
    isExpired?: boolean;
    lifecycle?: "UPCOMING" | "ONGOING" | "EXPIRED" | "CANCELLED";
    category: { id: string; name: string; slug: string; color: string | null };
    images: Array<{ url: string }>;
    organizer: { id: string; name: string; image: string | null };
    _count: { registrations: number; savedBy: number };
  }>;
  categories: Array<{ id: string; name: string; slug: string }>;
  years: string[];
  cities: string[];
  totalPages: number;
  totalItems: number;
  currentPage: number;
  perPage: number;
  currentType: string;
  currentSearch: string;
  currentCategory: string;
  currentCity: string;
  currentYear: string;
}

export function PastEventsClient({
  events,
  categories,
  years,
  cities,
  totalPages,
  totalItems,
  currentPage,
  perPage,
  currentType,
  currentSearch,
  currentCategory,
  currentCity,
  currentYear,
}: PastEventsClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = authClient.useSession();

  const updateParams = useCallback(
    (updates: Record<string, string>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value && !(key === "type" && value === "all")) {
          params.set(key, value);
        } else {
          params.delete(key);
        }
      });
      if (!("page" in updates)) {
        params.delete("page");
      }
      const qs = params.toString();
      router.push(qs ? `/events/past?${qs}` : "/events/past");
    },
    [router, searchParams],
  );

  const handleLogout = async () => {
    await authClient.signOut();
    router.refresh();
  };

  const hasFilters = currentType !== "all" || currentCategory || currentCity || currentYear || currentSearch;

  return (
    <main className="min-h-screen text-text-main">
      <Navbar isAuthenticated={!!session} onLogout={handleLogout} />

      <div className="max-w-[1360px] mx-auto px-5 sm:px-10 pt-28 pb-20">
        <div className="mb-4">
          <Link href="/events" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-lime transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to Upcoming Events
          </Link>
        </div>

        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl mb-3">Past Events Archive</h1>
          <p className="text-text-muted text-lg max-w-2xl">
            Browse completed workshops, hackathons, conferences, and college competitions preserved for reference.
          </p>
        </div>

        {/* Archive Type Tabs */}
        <div className="flex flex-wrap gap-2 mb-5" role="group" aria-label="Archive type">
          {ARCHIVE_TYPES.map((t) => {
            const active = (currentType || "all") === t.value;
            return (
              <button
                key={t.value}
                onClick={() => updateParams({ type: t.value })}
                aria-pressed={active}
                className={`px-4 py-2 rounded-xl text-[14px] font-semibold border transition-colors ${
                  active
                    ? "bg-lime border-lime text-[#0B0B08]"
                    : "bg-transparent border-border-bright text-text-main hover:bg-card-hover"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Search + City + Category + Year */}
        <div className="flex flex-wrap items-center gap-3 mb-8">
          <div className="flex-1 min-w-[220px]">
            <SearchBar defaultValue={currentSearch} placeholder="Search past events..." onSearch={(q) => updateParams({ q })} />
          </div>

          <select
            aria-label="Filter by category"
            value={currentCategory}
            onChange={(e) => updateParams({ category: e.target.value })}
            className="rounded-xl border border-border bg-card px-3 py-2.5 text-sm font-medium text-text-main focus:outline-none focus:border-lime/60 cursor-pointer"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by city"
            value={currentCity}
            onChange={(e) => updateParams({ city: e.target.value })}
            className="rounded-xl border border-border bg-card px-3 py-2.5 text-sm font-medium text-text-main focus:outline-none focus:border-lime/60 cursor-pointer"
          >
            <option value="">All Cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by year"
            value={currentYear}
            onChange={(e) => updateParams({ year: e.target.value })}
            className="rounded-xl border border-border bg-card px-3 py-2.5 text-sm font-medium text-text-main focus:outline-none focus:border-lime/60 cursor-pointer"
          >
            <option value="">All Years</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              onClick={() => router.push("/events/past")}
              className="inline-flex items-center gap-1.5 text-sm text-text-faint hover:text-lime transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              Clear filters
            </button>
          )}
        </div>

        <div className="mb-6">
          <p className="text-sm text-text-faint">
            {totalItems} archived event{totalItems !== 1 ? "s" : ""}
          </p>
        </div>

        {events.length > 0 ? (
          <>
            <ScrollStackGrid
              items={events}
              keyFor={(event) => event.id}
              renderCard={(event, i) => (
                <EventGridCard
                  id={event.id}
                  slug={event.slug}
                  title={event.title}
                  description={event.description}
                  date={event.date}
                  location={event.location}
                  capacity={event.capacity}
                  status={event.status}
                  categoryName={event.category.name}
                  categoryColor={event.category.color}
                  imageUrl={event.images[0]?.url}
                  organizerName={event.organizer.name}
                  registrationCount={event._count.registrations}
                  hideSeats={event.hideSeats}
                  isExpired={true}
                  lifecycle={event.lifecycle ?? "EXPIRED"}
                  savedCount={event._count.savedBy}
                  index={i}
                />
              )}
            />

            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              perPage={perPage}
              onPageChange={(page) => updateParams({ page: String(page) })}
              onPerPageChange={(pp) => updateParams({ perPage: String(pp) })}
            />
          </>
        ) : (
          <EmptyState
            title="No archived events found"
            description="Try adjusting your archive filters or browse live upcoming events."
            action={{
              label: "Browse Upcoming Events",
              onClick: () => router.push("/events"),
            }}
          />
        )}
      </div>

      <Footer />
    </main>
  );
}

"use client";

import type { ComponentProps, ReactNode } from "react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Navbar } from "@/components/layout/Navbar";
import { HeroSection } from "@/components/home/HeroSection";
import { fuzzyRank } from "@/lib/fuzzy";
import { authClient, signInWithGoogle } from "@/lib/auth-client";
import type { Event, StudentPassPreview } from "@/types";
import type { CategoryGrid as CategoryGridType } from "@/components/home/CategoryGrid";
import type { TrendingColleges as TrendingCollegesType } from "@/components/home/TrendingColleges";

const Schedule = dynamic(() => import("@/components/home/Schedule").then((m) => m.Schedule));
const CategoryGrid = dynamic(() => import("@/components/home/CategoryGrid").then((m) => m.CategoryGrid));
const TrendingColleges = dynamic(() => import("@/components/home/TrendingColleges").then((m) => m.TrendingColleges));
const JoinCta = dynamic(() => import("@/components/home/JoinCta").then((m) => m.JoinCta));
const ContactSection = dynamic(() => import("@/components/home/ContactSection").then((m) => m.ContactSection));
const EventDetailModal = dynamic(
  () => import("@/components/shared/EventDetailModal").then((m) => m.EventDetailModal),
  { ssr: false },
);

const subscribeNoop = () => () => {};

interface HomeClientProps {
  events: Event[];
  categories: ComponentProps<typeof CategoryGridType>["categories"];
  colleges: ComponentProps<typeof TrendingCollegesType>["colleges"];
  qr: string;
  aboutSection: ReactNode;
  footer: ReactNode;
  studentContext?: {
    firstName: string;
    college: string | null;
    savedIds: string[];
    registeredIds: string[];
    ticketCount: number;
    nextPass: StudentPassPreview | null;
  } | null;
}

export function HomeClient({
  events,
  categories,
  colleges,
  qr,
  aboutSection,
  footer,
  studentContext,
}: HomeClientProps) {
  const router = useRouter();
  const [detailEventId, setDetailEventId] = useState<string | null>(null);

  // Interactive discovery state (instant client-side filtering)
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [onlyFree, setOnlyFree] = useState(false);
  const [onlyTeam, setOnlyTeam] = useState(false);
  const [onlyThisWeek, setOnlyThisWeek] = useState(false);

  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const { data: session } = authClient.useSession();
  const isAuthenticated = mounted && !!session;

  // Backstop for cached logged-out homepage
  const role = (session?.user as { role?: string } | undefined)?.role;
  useEffect(() => {
    if (role === "SUPER_ADMIN") router.replace("/superadmin");
    else if (role === "ORGANIZER") router.replace("/admin");
  }, [role, router]);

  const filteredEvents = useMemo(() => {
    let pool = events.filter((ev) => {
      if (selectedCategory && ev.categorySlug !== selectedCategory) return false;
      if (onlyFree && !ev.isFree) return false;
      if (onlyTeam && ev.eventType !== "TEAM") return false;
      if (onlyThisWeek && !ev.isThisWeek) return false;
      return true;
    });

    if (searchQuery.trim()) {
      pool = fuzzyRank(pool, searchQuery, (ev) => [
        { text: ev.title, weight: 2 },
        { text: ev.cat, weight: 1.2 },
        ev.college,
        ev.venue,
        ev.organizerName,
        { text: ev.sub, weight: 0.4 },
      ]);
    }

    return pool;
  }, [events, selectedCategory, onlyFree, onlyTeam, onlyThisWeek, searchQuery]);

  const clearAllFilters = () => {
    setSearchQuery("");
    setSelectedCategory("");
    setOnlyFree(false);
    setOnlyTeam(false);
    setOnlyThisWeek(false);
  };

  const detailEvent = detailEventId ? events.find((e) => e.id === detailEventId) || null : null;

  const openDetails = (id: string) => {
    const slug = events.find((e) => e.id === id)?.slug;
    if (slug) router.push(`/events/${slug}`);
    else setDetailEventId(id);
  };

  const handleRegisterClick = (id: string) => {
    const event = events.find((e) => e.id === id);
    if (!event) return;
    const target = `/events/${event.slug}?register=true`;
    if (isAuthenticated) {
      router.push(target);
    } else {
      signInWithGoogle(target).then(({ error }) => {
        if (error) toast.error(error.message || "Couldn't reach Google sign-in. Please try again.");
      });
    }
  };

  const handleLogout = async () => {
    await authClient.signOut();
    router.refresh();
  };

  return (
    <div className="min-h-screen text-[var(--color-text-main)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[2000] focus:rounded-xl focus:bg-[var(--color-lime)] focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-white"
      >
        Skip to main content
      </a>

      <Navbar isAuthenticated={isAuthenticated} onLogout={handleLogout} />

      <main id="main-content">
        <HeroSection
          events={events}
          campusCount={colleges.length}
          qr={qr}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          matchCount={filteredEvents.length}
          studentContext={studentContext}
          onOpenDetails={openDetails}
          onOpenRegister={handleRegisterClick}
        />

        <Schedule
          events={filteredEvents}
          totalEventsCount={events.length}
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onlyFree={onlyFree}
          onToggleFree={() => setOnlyFree((v) => !v)}
          onlyTeam={onlyTeam}
          onToggleTeam={() => setOnlyTeam((v) => !v)}
          onlyThisWeek={onlyThisWeek}
          onToggleThisWeek={() => setOnlyThisWeek((v) => !v)}
          searchQuery={searchQuery}
          onClearAll={clearAllFilters}
          isAuthenticated={isAuthenticated}
          onOpenDetails={openDetails}
          onOpenRegister={handleRegisterClick}
        />

        <CategoryGrid categories={categories} />

        <TrendingColleges colleges={colleges} />

        <JoinCta
          isAuthenticated={isAuthenticated}
          firstName={studentContext?.firstName}
          ticketCount={studentContext?.ticketCount}
        />

        {aboutSection}

        <ContactSection />
      </main>

      {footer}

      {detailEventId && (
        <EventDetailModal
          isOpen
          onClose={() => setDetailEventId(null)}
          event={detailEvent}
          onRegister={() => {
            if (detailEventId) handleRegisterClick(detailEventId);
          }}
        />
      )}
    </div>
  );
}

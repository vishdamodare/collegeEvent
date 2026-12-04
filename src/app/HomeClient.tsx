"use client";

import type { ComponentProps } from "react";

import { useEffect, useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/home/HeroSection";
import { Schedule } from "@/components/home/Schedule";
import { CategoryGrid } from "@/components/home/CategoryGrid";
import { TrendingColleges } from "@/components/home/TrendingColleges";
import { JoinCta } from "@/components/home/JoinCta";
import { EventDetailModal } from "@/components/shared/EventDetailModal";
import { AboutSection } from "@/components/home/AboutSection";
import { ContactSection } from "@/components/home/ContactSection";
import { Event } from "@/types";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { authClient, signInWithGoogle } from "@/lib/auth-client";

interface HomeClientProps {
  events: Event[];
  categories: ComponentProps<typeof CategoryGrid>["categories"];
  colleges: ComponentProps<typeof TrendingColleges>["colleges"];
  qr: string;
}

export function HomeClient({ events, categories, colleges, qr }: HomeClientProps) {
  const router = useRouter();
  const [detailEventId, setDetailEventId] = useState<string | null>(null);

  const { data: session } = authClient.useSession();
  const isAuthenticated = !!session;

  // Backstop for the cached logged-out homepage: the server (app/home-live) redirects staff, but a client-side
  // navigation can reuse a copy of "/" cached before login. Role is a Better Auth additionalField (not in the client type).
  const role = (session?.user as { role?: string } | undefined)?.role;
  useEffect(() => {
    if (role === "SUPER_ADMIN") router.replace("/superadmin");
    else if (role === "ORGANIZER") router.replace("/admin");
  }, [role, router]);

  const detailEvent = detailEventId ? events.find((e) => e.id === detailEventId) || null : null;

  // "View" opens the event's full page (banner, time, fee, prizes, rules, registration). The small popup is only a fallback for an event with no page address.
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
      // Logged out: Google first, then straight back to this event's registration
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
    <main className="min-h-screen bg-[var(--color-background)] text-[var(--color-text-main)]">
      <Navbar
        isAuthenticated={isAuthenticated}
        onLogout={handleLogout}
      />

      <HeroSection
        events={events}
        campuses={colleges.map((c) => c.short ?? c.name)}
        qr={qr}
        onOpenDetails={openDetails}
        onOpenRegister={handleRegisterClick}
      />

      <Schedule
        events={events}
        onOpenDetails={openDetails}
      />

      <CategoryGrid categories={categories} />

      <TrendingColleges colleges={colleges} />

      {!isAuthenticated && <JoinCta />}

      <AboutSection />

      <ContactSection />

      <Footer />

      <EventDetailModal
        isOpen={!!detailEventId}
        onClose={() => setDetailEventId(null)}
        event={detailEvent}
        onRegister={() => {
          if (detailEventId) handleRegisterClick(detailEventId);
        }}
      />
    </main>
  );
}

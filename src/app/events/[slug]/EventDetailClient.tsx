"use client";
import { isEventExpired, isUnlimited } from "@/lib/event-flags";

import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";

const subscribeNoop = () => () => {};
import { EventDescription } from "@/components/events/EventDescription";
import { extractPrizesFromDescription } from "@/lib/prize-parser";
import {
  AccentHeading,
  EventFaqsSection,
  EventPrizesSection,
  EventRulesSection,
  EventSponsorsAndContactSection,
  EventTimelineSection,
  EventVenueAndTicketsSection,
  priceLabel,
  type PublicEventDetails,
} from "@/components/events/EventExtraDetails";
import Image from "next/image";
import Link from "next/link";
import { campusFor } from "@/lib/campuses";
import { motion, MotionConfig } from "framer-motion";
import { formatDistanceToNowStrict } from "date-fns";
import { formatEventDateFull, formatEventDateShort, formatEventTime } from "@/lib/date-ist";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CalendarPlus,
  CheckCircle,
  Clock,
  ExternalLink,
  Globe,
  HelpCircle,
  LayoutGrid,
  Mail,
  MapPin,
  Monitor,
  QrCode,
  Share2,
  ShieldCheck,
  Ticket,
  Trophy,
  UserCheck,
  Users,
  X,
} from "lucide-react";

const Instagram = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const Linkedin = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { SaveButton } from "@/components/shared/SaveButton";
import { EventGridCard } from "@/components/events/EventGridCard";
import { authClient, signInWithGoogle } from "@/lib/auth-client";
import { useRouter, useSearchParams } from "next/navigation";
import { cancelRegistration, trackExternalRegistration } from "@/actions/registrations";
import { RegistrationWizard, type WizardProfile } from "@/components/shared/RegistrationWizard";
import { toast } from "sonner";
import { CheckInWatcher } from "@/components/dashboard/CheckInWatcher";
import { cn } from "@/utils/cn";

interface EventDetailClientProps {
  event: {
    id: string;
    slug: string;
    title: string;
    description: string;
    date: Date;
    location: string;
    capacity: number;
    isClosed: boolean;
    status: string;
    eventType: string;
    teamMinSize: number;
    teamMaxSize: number;
    category: { id: string; name: string; slug: string; color?: string | null };
    images: Array<{ id: string; url: string; isHero: boolean }>;
    organizer: {
      id: string;
      name: string;
      totalEvents?: number;
      email: string;
      image: string | null;
      organizerProfile?: {
        college: string;
        department: string;
        position: string;
        description?: string | null;
        website?: string | null;
        instagram?: string | null;
        linkedin?: string | null;
        address?: string | null;
        verificationStatus?: string | null;
      } | null;
    };
    _count: { registrations: number; savedBy: number };
  };
  relatedEvents: Array<{
    id: string;
    slug: string;
    title: string;
    description: string;
    date: Date;
    location: string;
    capacity: number;
    status: string;
    category: { id: string; name: string; slug: string; color?: string | null };
    images: Array<{ url: string }>;
    _count: { registrations: number };
    hideSeats?: boolean;
  }>;
  isRegistered?: boolean;
  registrationDetails?: {
    id: string;
    status: string;
    checkedIn: boolean;
    registeredAt: string;
    ticket: {
      id: string;
      ticketNumber: string;
      qrCode: string | null;
      status: string;
    } | null;
  } | null;
  initialProfile?: WizardProfile | null;
  details?: PublicEventDetails | null;
}

export function EventDetailClient({
  event,
  relatedEvents,
  isRegistered: initialIsRegistered = false,
  registrationDetails: initialRegDetails = null,
  initialProfile = null,
  details = null,
}: EventDetailClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const { data: session } = authClient.useSession();
  const isAuthenticated = mounted && !!session;
  const [heroFailed, setHeroFailed] = useState(false);
  const [registered, setRegistered] = useState(initialIsRegistered);
  const [regDetails, setRegDetails] = useState(initialRegDetails);
  const [isPending, startTransition] = useTransition();
  const [wizardOpened, setIsWizardOpen] = useState(false);
  const [askLogin, setAskLogin] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("about");
  const externalUrl = details?.externalRegistrationUrl;
  // ?register=true (back from login) opens the wizard once the student session is known
  const autoOpen =
    !externalUrl &&
    searchParams.get("register") === "true" &&
    (session?.user as { role?: string } | undefined)?.role === "STUDENT" &&
    !registered;
  const isWizardOpen = wizardOpened || autoOpen;

  const heroImage = event.images.find((i) => i.isHero)?.url || event.images[0]?.url;
  const gallery = event.images.filter((i) => !i.isHero);
  const unlimited = isUnlimited(event.capacity);
  const seatsLeft = event.capacity - event._count.registrations;
  const [now] = useState(() => Date.now());
  const hideSeats = !!details?.hideSeats;
  const isSoldOut = !hideSeats && seatsLeft <= 0;
  const isExpired = isEventExpired(event, { schedule: { end: details?.endsAt || undefined } }, now);
  const displayStatus = isExpired && event.status !== "CANCELLED" ? "EXPIRED" : event.status;

  const handleLogout = async () => {
    await authClient.signOut();
    router.refresh();
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: event.title,
          text: event.description.slice(0, 100),
          url: window.location.href,
        });
        return;
      }
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied to clipboard!");
    } catch {
      toast.error("Could not copy the link.");
    }
  };

  // Outside-registration events (Google Form, fest portal): login to CollegeEvent first, count the click, then go there.
  // Back from login (?register=true) there is no click to open a tab from, so continue in this tab.
  const continued = useRef(false);
  useEffect(() => {
    try {
      const key = `ce:viewed:${event.id}`;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // sessionStorage unavailable
    }
    void fetch(`/api/events/${event.id}/click`, { method: "POST", keepalive: true }).catch(() => {});
  }, [event.id]);

  useEffect(() => {
    if (!externalUrl || !session || continued.current || searchParams.get("register") !== "true") return;
    continued.current = true;
    window.history.replaceState(null, "", `/events/${event.slug}`); // Back must not re-trigger this
    trackExternalRegistration(event.id).finally(() => window.location.assign(externalUrl));
  }, [externalUrl, session, searchParams, event.id, event.slug]);

  const handleRegister = () => {
    if (externalUrl && session) {
      void trackExternalRegistration(event.id); // not awaited: the tab must open inside the click
      window.open(externalUrl, "_blank", "noopener,noreferrer");
      return;
    }
    if (!session) {
      // Say why first; after login they come back here with ?register=true (wizard opens, or the outside link continues)
      setAskLogin(true);
      return;
    }
    setIsWizardOpen(true);
  };

  const handleCancelRegistration = () => {
    if (!regDetails?.id) return;
    if (!confirm("Are you sure you want to cancel your registration for this event?")) return;
    
    startTransition(async () => {
      const res = await cancelRegistration(regDetails.id);
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success("Registration cancelled successfully.");
        setRegistered(false);
        setRegDetails(null);
        router.refresh();
      }
    });
  };

  const returnTo = `/events/${event.slug}?register=true`;
  const externalHost = externalUrl ? new URL(externalUrl).hostname.replace(/^www\./, "") : "";
  const googleCalHref = (() => {
    const start = new Date(event.date);
    const end = details?.end ? new Date(details.end) : new Date(start.getTime() + 2 * 60 * 60 * 1000);
    const fmtCal = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const p = new URLSearchParams({
      action: "TEMPLATE",
      text: event.title,
      dates: `${fmtCal(start)}/${fmtCal(end)}`,
      location: event.location,
      details: event.description.slice(0, 400),
    });
    return `https://calendar.google.com/calendar/render?${p.toString()}`;
  })();

  const extractedPrizes = extractPrizesFromDescription(event.description);
  const effectivePrizes = details?.prizes?.length ? details.prizes : extractedPrizes.prizes;
  const displayDescription = extractedPrizes.cleanedDescription || event.description;
  const totalPrizePool = effectivePrizes.reduce((s, p) => s + (Number(p.cashPrize) > 0 ? Number(p.cashPrize) : 0), 0);
  const campus = campusFor(event.organizer.organizerProfile?.college);
  const hostName = campus?.name ?? event.organizer.organizerProfile?.college ?? event.organizer.name;
  const plainSummary = displayDescription
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "")
    .replace(/[#*_>`~-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const modeLabel = (details?.venueType || "OFFLINE").toLowerCase();

  return (
    <MotionConfig reducedMotion="user">
      {askLogin && (
        <LoginPrompt
          onClose={() => setAskLogin(false)}
          onGoogle={() =>
            signInWithGoogle(returnTo).then(({ error }) => {
              if (error) toast.error(error.message || "Couldn't reach Google sign-in. Please try again.");
            })
          }
          emailHref={`/login?callbackUrl=${encodeURIComponent(returnTo)}`}
          message={
            externalHost
              ? `Registration for this event happens on ${externalHost}. Log in to CollegeEvent first, and we'll bring you back here and take you there.`
              : "Log in first, and we'll bring you back to this event to finish registering."
          }
        />
      )}
    <main className="min-h-screen text-text-main">
      <Navbar isAuthenticated={isAuthenticated} onLogout={handleLogout} />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-30 pb-16 sm:pb-20">
        {/* Back link */}
        <div className="mb-3 sm:mb-4 flex items-center justify-between gap-4">
          <Link
            href="/events"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-text-muted hover:text-text-main transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            All events
          </Link>
          {campus ? (
            <Link
              href={`/colleges/${campus.slug}`}
              className="inline-flex items-center gap-2 text-xs font-semibold text-text-muted hover:text-[var(--color-lime)] transition-colors min-w-0 max-w-[65%] sm:max-w-md"
            >
              {campus.logo && (
                <span className="relative w-5 h-5 rounded bg-white overflow-hidden shrink-0 border border-border/40">
                  <Image src={campus.logo} alt="" fill className="object-contain p-0.5" sizes="20px" />
                </span>
              )}
              <span className="truncate sm:hidden">{campus.short || hostName}</span>
              <span className="truncate hidden sm:inline">{hostName}</span>
            </Link>
          ) : (
            <span className="text-xs font-medium text-text-faint truncate max-w-[65%] sm:max-w-md">{hostName}</span>
          )}
        </div>

        {/* Split Hero Card (Poster on top on mobile, split left-copy / right-poster on lg+) */}
        <section className="relative rounded-2xl sm:rounded-3xl border border-border bg-card overflow-hidden shadow-[0_18px_45px_-26px_rgba(0,0,0,0.45)]">
          <div className="relative grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] items-stretch">
            {/* Poster (first on mobile, right on desktop) */}
            <div className="order-1 lg:order-2 relative aspect-[16/9] lg:aspect-auto lg:min-h-[320px] bg-black/90 overflow-hidden border-b lg:border-b-0 lg:border-l border-border">
              {heroImage && !heroFailed ? (
                <>
                  <Image src={heroImage} alt="" aria-hidden fill className="object-cover scale-125 blur-2xl opacity-55" sizes="(max-width: 1024px) 100vw, 50vw" />
                  <Image
                    onError={() => setHeroFailed(true)}
                    src={heroImage}
                    alt={event.title}
                    fill
                    className="object-contain"
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                  />
                </>
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-cobalt/25 via-card to-transparent flex items-center justify-center">
                  <Calendar className="w-12 h-12 text-text-faint" aria-hidden />
                </div>
              )}
              {externalUrl && (
                <span className="hidden sm:inline-flex items-center gap-1.5 absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-medium bg-black/65 text-white/90 backdrop-blur-md border border-white/15">
                  <ExternalLink className="w-3 h-3" aria-hidden />
                  {externalHost}
                </span>
              )}
            </div>

            {/* Hero Copy & Primary CTA */}
            <div className="order-2 lg:order-1 p-4 sm:p-7 lg:p-8 flex flex-col justify-between gap-4 sm:gap-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-xs font-semibold border border-border bg-[var(--color-bg-elevated)] text-text-main">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: event.category.color || "var(--color-lime)" }} />
                    {event.category.name}
                  </span>
                  <StatusBadge status={displayStatus} />
                </div>

                <h1 className="text-[24px] sm:text-[34px] lg:text-[38px] font-anton tracking-tight text-text-main leading-[1.08] text-balance">
                  {event.title}
                </h1>

                {plainSummary && (
                  <p className="text-sm sm:text-[15px] text-text-muted leading-relaxed line-clamp-2">
                    {plainSummary}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs sm:text-[13px] text-text-muted">
                  <span className="inline-flex items-center gap-1.5 font-medium text-text-main">
                    <Calendar className="w-4 h-4 text-[var(--color-lime)] shrink-0" aria-hidden />
                    {formatEventDateFull(event.date)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[var(--color-lime)] shrink-0" aria-hidden />
                    {formatEventTime(event.date)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <MapPin className="w-4 h-4 text-[var(--color-lime)] shrink-0" aria-hidden />
                    <span className="truncate">{details?.venueType === "ONLINE" ? "Online" : event.location}</span>
                  </span>
                </div>
              </div>

              {/* Hero Action Row (Register button hidden on mobile where pinned bottom bar already provides it) */}
              <div className="flex items-center gap-2.5 pt-1">
                <div className="hidden lg:block shrink-0">
                  {registered && session ? (
                    <a
                      href="#register-card"
                      className="btn btn-primary inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold"
                    >
                      <QrCode className="w-4 h-4" aria-hidden />
                      View My Ticket
                    </a>
                  ) : isExpired ? (
                    <span className="inline-flex items-center px-5 py-3 rounded-xl text-sm font-semibold bg-[var(--color-bg-elevated)] border border-border text-text-faint">
                      Event Expired
                    </span>
                  ) : isSoldOut ? (
                    <span className="inline-flex items-center px-5 py-3 rounded-xl text-sm font-semibold bg-[var(--color-bg-elevated)] border border-border text-text-faint">
                      Sold Out
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleRegister}
                      className="btn btn-primary inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold cursor-pointer"
                    >
                      <span>Register Now</span>
                      <ArrowRight className="w-4 h-4" aria-hidden />
                    </button>
                  )}
                </div>

                <SaveButton eventId={event.id} size="md" showLabel className="h-10 rounded-xl px-3.5 max-lg:flex-1" />
                <a
                  href={googleCalHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Add to Google Calendar"
                  className="lg:hidden h-10 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl border border-border bg-[var(--color-bg-elevated)] text-text-muted hover:text-text-main hover:border-border-bright text-xs font-semibold transition-colors flex-1"
                >
                  <CalendarPlus className="w-4 h-4 shrink-0" aria-hidden />
                  <span>Calendar</span>
                </a>
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share this event"
                  className="w-10 h-10 shrink-0 rounded-xl border border-border bg-[var(--color-bg-elevated)] text-text-muted hover:text-text-main hover:border-border-bright flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4" aria-hidden />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Horizontal Section Tabs (sticky-friendly, mobile scrollable) */}
        {(() => {
          const tabs = [
            { id: "about", label: "Overview", icon: LayoutGrid, show: true },
            { id: "prizes", label: "Prizes", icon: Trophy, show: effectivePrizes.length > 0 },
            { id: "timeline", label: "Timeline", icon: Calendar, show: true },
            { id: "rules", label: "Guidelines", icon: ShieldCheck, show: Boolean(details && Object.values(details.rules).some(Boolean)) },
            { id: "faqs", label: "FAQs", icon: HelpCircle, show: Boolean(details?.faqs?.length) },
            { id: "host", label: "Host", icon: Users, show: true },
          ].filter((t) => t.show);
          return (
            <nav
              aria-label="Event sections"
              className="mt-6 border-b border-border flex items-center gap-1 sm:gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {tabs.map((t) => {
                const Icon = t.icon;
                const isActive = activeTab === t.id;
                return (
                  <a
                    key={t.id}
                    href={`#${t.id}`}
                    onClick={() => setActiveTab(t.id)}
                    className={cn(
                      "inline-flex items-center gap-2 px-3.5 sm:px-5 py-3 text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition-colors",
                      isActive
                        ? "border-[var(--color-lime)] text-text-main"
                        : "border-transparent text-text-muted hover:text-text-main",
                    )}
                  >
                    <Icon className={cn("w-4 h-4", isActive ? "text-[var(--color-lime)]" : "text-text-faint")} aria-hidden />
                    {t.label}
                  </a>
                );
              })}
            </nav>
          );
        })()}

        {/* Balanced 2-Column Body Grid */}
        <div className="mt-7 grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-6 lg:gap-8 items-start">
          {/* LEFT COLUMN: About, Event Details Grid, Prizes, Timeline, Venue/Tickets, Gallery */}
          <div className="min-w-0 space-y-8 order-2 lg:order-1">
            {/* About */}
            <motion.section
              id="about"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="space-y-4 scroll-mt-24"
            >
              {event.slug === "techithon-27" && (
                <Link
                  href="/techithon-27"
                  className="block rounded-xl bg-[#2B3CFF] px-4 py-3.5 text-white shadow-[4px_4px_0_#FF5A2D] sm:px-6 sm:py-5 transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2B3CFF]"
                >
                  <span className="block text-base font-bold leading-snug sm:text-lg">Visit the TECHITHON&apos;27 website</span>
                  <span className="mt-0.5 block text-[13px] text-white/85 sm:text-sm">Games, events, prize and your ticket.</span>
                </Link>
              )}
              <AccentHeading title="About this Event" />
              <div className="rounded-2xl border border-border bg-card p-5 sm:p-7 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-[0_10px_28px_-18px_rgba(0,0,0,0.75)]">
                <EventDescription text={displayDescription} variant="editorial" />
              </div>
            </motion.section>

            {/* Structured Event Details Grid (2 cols on mobile, 3 cols on sm+) */}
            <section className="space-y-4">
              <AccentHeading title="Event Details" />
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
                {[
                  { icon: Users, label: "Organizer", value: hostName },
                  { icon: Calendar, label: "Date", value: formatEventDateShort(event.date) },
                  { icon: Monitor, label: "Mode", value: modeLabel[0].toUpperCase() + modeLabel.slice(1) },
                  {
                    icon: UserCheck,
                    label: "Participation",
                    value: event.eventType === "TEAM" ? `Team (${event.teamMinSize}–${event.teamMaxSize})` : "Individual",
                  },
                  { icon: Ticket, label: "Registration Fee", value: priceLabel(details) },
                  {
                    icon: MapPin,
                    label: "Location",
                    value: details?.venueType === "ONLINE" ? "Online" : event.location,
                  },
                ].map(({ icon: Icon, label, value }) => (
                  <div
                    key={label}
                    className="group rounded-2xl border border-border bg-card p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-[0_10px_28px_-18px_rgba(0,0,0,0.75)] hover:border-border-bright transition-all duration-200"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-8 h-8 rounded-xl shrink-0 flex items-center justify-center bg-[color-mix(in_srgb,var(--color-lime)_12%,var(--color-bg-elevated))] border border-[color-mix(in_srgb,var(--color-lime)_20%,transparent)] text-[var(--color-lime)] transition-transform duration-200 group-hover:scale-105">
                        <Icon className="w-4 h-4" aria-hidden />
                      </span>
                      <p className="text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider text-text-faint truncate">{label}</p>
                    </div>
                    <p className="text-[13px] sm:text-[13.5px] font-bold text-text-main break-words leading-snug">{value}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Prizes */}
            {effectivePrizes.length > 0 && (
              <EventPrizesSection prizes={effectivePrizes} bonusNote={extractedPrizes.bonusNote} />
            )}

            {/* Event Timeline */}
            <EventTimelineSection startDate={event.date} details={details} nowMs={now} />

            {/* Venue, Tickets & Links */}
            {details && <EventVenueAndTicketsSection details={details} />}

            {/* Gallery */}
            {gallery.length > 0 && (
              <section className="space-y-4">
                <AccentHeading title="Event Gallery" />
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {gallery.map((img) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setLightboxUrl(img.url)}
                      className="group relative aspect-video rounded-2xl overflow-hidden border border-border bg-card hover:border-[var(--color-lime)]/60 transition-all cursor-zoom-in"
                    >
                      <Image
                        src={img.url}
                        alt={event.title}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                        sizes="(max-width: 768px) 50vw, 33vw"
                      />
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* RIGHT COLUMN: Registration Card, Rules & Guidelines, FAQs, Event Host, Sponsors & Coordinator */}
          <div className={cn("min-w-0 space-y-7 lg:order-2", registered ? "order-1" : "order-3")}>
            {/* Registration Card */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              id="register-card"
              className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm scroll-mt-24"
            >
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm text-text-muted font-medium">Entry Fee</span>
                  <span className="text-xl font-anton tracking-tight text-text-main">{priceLabel(details)}</span>
                </div>

                {/* Seats progress (only if limited & not external) */}
                {!hideSeats && !unlimited && (
                  <div className="space-y-1.5">
                    <div className="w-full h-1.5 rounded-full bg-[var(--color-bg-elevated)] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${isSoldOut ? "bg-red-500" : "bg-[var(--color-lime)]"}`}
                        style={{ width: `${Math.min(100, (event._count.registrations / event.capacity) * 100)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11.5px] text-text-faint">
                      <span>{event._count.registrations.toLocaleString()} registered</span>
                      <span className={isSoldOut ? "text-red-400 font-semibold" : ""}>
                        {isSoldOut ? "Sold Out" : `${seatsLeft.toLocaleString()} left`}
                      </span>
                    </div>
                  </div>
                )}

                {/* Registration button / Ticket block */}
                <div>
                  {registered && session ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-emerald-400 font-semibold bg-emerald-500/10 border border-emerald-500/20 px-3 py-2.5 rounded-xl text-sm justify-center">
                        <CheckCircle className="w-4.5 h-4.5" />
                        Successfully Registered
                      </div>
                      {regDetails?.ticket && (
                        <div className="bg-[var(--color-bg-elevated)] border border-border p-3 rounded-xl space-y-2 text-xs">
                          <div className="flex justify-between">
                            <span className="text-text-faint">Ticket Number:</span>
                            <span className="font-mono font-medium text-text-main">{regDetails.ticket.ticketNumber}</span>
                          </div>
                          {regDetails.ticket.qrCode && (
                            <div className="flex flex-col items-center py-2 border-y border-border/50 my-1">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={regDetails.ticket.qrCode} alt="Ticket QR Code" className="w-52 h-52 bg-white p-1.5 rounded-lg" />
                              <p className="text-[10px] text-text-faint mt-1.5">Scan at venue for check-in</p>
                            </div>
                          )}
                          <CheckInWatcher ticketId={regDetails.ticket.id} eventTitle={event.title} initialCheckedIn={regDetails.checkedIn} />
                          <div className="flex justify-between">
                            <span className="text-text-faint">Status:</span>
                            <span className="capitalize font-medium text-lime">{regDetails.status.toLowerCase()}</span>
                          </div>
                        </div>
                      )}
                      <div className="flex flex-col gap-2 pt-1">
                        {regDetails?.ticket && (
                          <Link href={`/dashboard/tickets/${regDetails.ticket.id}`} className="w-full btn btn-secondary text-xs flex items-center justify-center gap-1.5 py-2.5">
                            <QrCode className="w-4 h-4" />
                            View Digital Ticket
                          </Link>
                        )}
                        {!isExpired && (
                          <button
                            onClick={handleCancelRegistration}
                            disabled={isPending}
                            className="w-full text-center text-xs text-red-400 hover:text-red-300 transition-colors py-1 cursor-pointer bg-transparent border-none outline-none disabled:opacity-50"
                          >
                            {isPending ? "Cancelling..." : "Cancel Registration"}
                          </button>
                        )}
                      </div>
                    </div>
                  ) : isExpired ? (
                    <button disabled className="w-full opacity-60 cursor-not-allowed bg-[var(--color-bg-elevated)] border border-border text-text-faint py-3 rounded-xl text-sm font-semibold">
                      Event Expired
                    </button>
                  ) : !session || externalUrl ? (
                    <button onClick={handleRegister} className="w-full btn btn-primary flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm cursor-pointer">
                      <span>{externalUrl ? `Register on ${externalHost || "Official Site"}` : "Register Now"}</span>
                      <ArrowRight className="w-4 h-4" aria-hidden />
                    </button>
                  ) : (session.user as { role?: string }).role !== "STUDENT" ? (
                    <button disabled className="w-full opacity-60 cursor-not-allowed bg-[var(--color-bg-elevated)] border border-border text-text-faint py-3 rounded-xl text-sm font-semibold">
                      Only Students Can Register
                    </button>
                  ) : isSoldOut ? (
                    <button disabled className="w-full opacity-60 cursor-not-allowed bg-[var(--color-bg-elevated)] border border-border text-text-faint py-3 rounded-xl text-sm font-semibold">
                      Sold Out
                    </button>
                  ) : (
                    <button
                      onClick={handleRegister}
                      disabled={isPending || !(priceLabel(details) === "Free" || details?.payAtVenue)}
                      className="w-full btn btn-primary flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {priceLabel(details) === "Free" ? "Register Now (Free)" : details?.payAtVenue ? "Register Now · pay at venue" : "Online payment coming soon"}
                    </button>
                  )}
                </div>

                {/* 3-Column Mini Stats Strip */}
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-border text-center">
                  <div className="px-1">
                    <Users className="w-4 h-4 text-text-faint mx-auto mb-1" aria-hidden />
                    <p className="text-[11px] font-semibold text-text-main leading-tight">
                      {event.eventType === "TEAM" ? `Team ${event.teamMinSize}–${event.teamMaxSize}` : "Individual"}
                    </p>
                    <p className="text-[10px] text-text-faint">Participation</p>
                  </div>
                  <div className="px-1 border-x border-border">
                    <Monitor className="w-4 h-4 text-text-faint mx-auto mb-1" aria-hidden />
                    <p className="text-[11px] font-semibold text-text-main leading-tight capitalize">{modeLabel}</p>
                    <p className="text-[10px] text-text-faint">Mode</p>
                  </div>
                  <div className="px-1">
                    <Trophy className="w-4 h-4 text-text-faint mx-auto mb-1" aria-hidden />
                    <p className="text-[11px] font-semibold text-text-main leading-tight tabular-nums">
                      {totalPrizePool > 0
                        ? `₹${totalPrizePool.toLocaleString("en-IN")}`
                        : hideSeats || unlimited
                          ? "Open"
                          : `${seatsLeft.toLocaleString()}`}
                    </p>
                    <p className="text-[10px] text-text-faint">
                      {totalPrizePool > 0 ? "Total Prizes" : hideSeats || unlimited ? "Entry" : "Seats Left"}
                    </p>
                  </div>
                </div>

                {!isExpired && details?.registrationCloses && new Date(details.registrationCloses).getTime() > now && (
                  <p className="text-xs text-text-muted bg-[var(--color-bg-elevated)] border border-border rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-text-faint">Closes in</span>
                    <span className="font-semibold text-[var(--color-lime)]" suppressHydrationWarning>{formatDistanceToNowStrict(new Date(details.registrationCloses))}</span>
                  </p>
                )}

                {/* Quick Actions */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border">
                  <SaveButton eventId={event.id} size="md" showLabel className="rounded-xl" />
                  <a
                    href={googleCalHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 p-2 rounded-xl border border-border bg-[var(--color-bg-elevated)] text-text-muted hover:text-text-main hover:border-border-bright transition-all text-xs font-medium"
                  >
                    <CalendarPlus className="w-4 h-4 shrink-0" />
                    <span>Calendar</span>
                  </a>
                  <button
                    onClick={handleShare}
                    className="flex items-center justify-center gap-1.5 p-2 rounded-xl border border-border bg-[var(--color-bg-elevated)] text-text-muted hover:text-text-main hover:border-border-bright transition-all text-xs font-medium cursor-pointer"
                  >
                    <Share2 className="w-4 h-4 shrink-0" />
                    <span>Share</span>
                  </button>
                </div>
              </div>
            </motion.div>

            {/* Rules & Guidelines */}
            {details && <EventRulesSection rules={details.rules} />}

            {/* FAQs */}
            {details && <EventFaqsSection faqs={details.faqs} />}

            {/* Event Host */}
            <section id="host" className="space-y-3.5 scroll-mt-24">
              <AccentHeading title="Event Host" />
              <div className="bg-card border border-border rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-[0_10px_28px_-18px_rgba(0,0,0,0.75)] hover:border-border-bright transition-colors">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {(() => {
                      const logo = campus?.logo;
                      if (logo) {
                        return (
                          <div className="relative w-12 h-12 rounded-xl bg-white border border-border/40 shrink-0 overflow-hidden">
                            <Image src={logo} alt="" fill className="object-contain p-1.5" sizes="48px" />
                          </div>
                        );
                      }
                      const college = event.organizer.organizerProfile?.college || "College";
                      const words = college
                        .replace(/\b(of|and|the|engineering|technology|college|institute|university)\b/gi, "")
                        .trim()
                        .split(/\s+/);
                      const initials = words.length >= 2 ? words[0][0] + words[1][0] : words[0].substring(0, 3);
                      return (
                        <div className="w-12 h-12 rounded-xl bg-[color-mix(in_srgb,var(--color-lime)_12%,transparent)] border border-[color-mix(in_srgb,var(--color-lime)_24%,transparent)] flex items-center justify-center font-bold text-[var(--color-lime)] text-sm shrink-0">
                          {initials.toUpperCase()}
                        </div>
                      );
                    })()}
                    <div className="min-w-0">
                      {campus ? (
                        <Link href={`/colleges/${campus.slug}`} className="text-[15px] font-bold text-text-main hover:text-[var(--color-lime)] hover:underline leading-tight transition-colors block break-words">
                          {campus.name}
                        </Link>
                      ) : (
                        <span className="text-[15px] font-bold text-text-main leading-tight block break-words">{hostName}</span>
                      )}
                      <span className="text-xs text-text-muted mt-0.5 block break-words">
                        {event.organizer.name} · {event.organizer.organizerProfile?.position || "Coordinator"}
                      </span>
                    </div>
                  </div>
                  {event.organizer.organizerProfile?.verificationStatus === "APPROVED" && (
                    <span className="shrink-0 text-[var(--color-lime)] flex items-center gap-1 text-[10.5px] font-bold bg-[color-mix(in_srgb,var(--color-lime)_12%,transparent)] border border-[color-mix(in_srgb,var(--color-lime)_24%,transparent)] px-2 py-0.5 rounded-full">
                      <CheckCircle className="w-3 h-3" aria-hidden /> Verified Host
                    </span>
                  )}
                </div>

                {event.organizer.organizerProfile?.description && (
                  <p className="text-xs text-text-muted leading-relaxed border-l-2 border-border pl-3">
                    {event.organizer.organizerProfile.description}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border/60 text-xs">
                  <div className="space-y-1 text-text-muted min-w-0">
                    <a href={`mailto:${event.organizer.email}`} className="flex items-center gap-1.5 hover:text-[var(--color-lime)] transition-colors truncate">
                      <Mail className="w-3.5 h-3.5 text-text-faint shrink-0" aria-hidden />
                      <span className="truncate">{event.organizer.email}</span>
                    </a>
                    <p className="flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-text-faint shrink-0" aria-hidden />
                      <span>{event.organizer.organizerProfile?.department || "General"}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {event.organizer.organizerProfile?.website && (
                      <a
                        href={event.organizer.organizerProfile.website.startsWith("http") ? event.organizer.organizerProfile.website : `https://${event.organizer.organizerProfile.website}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-[var(--color-bg-elevated)] border border-border hover:border-border-bright font-bold transition-colors text-[11px] inline-flex items-center gap-1"
                      >
                        <Globe className="w-3.5 h-3.5 text-text-faint" aria-hidden /> Website ↗
                      </a>
                    )}
                    {event.organizer.organizerProfile?.instagram && (
                      <a
                        href={`https://instagram.com/${event.organizer.organizerProfile.instagram}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Instagram"
                        className="w-8 h-8 rounded-lg bg-[var(--color-bg-elevated)] border border-border hover:border-border-bright flex items-center justify-center text-text-muted hover:text-text-main transition-colors"
                      >
                        <Instagram className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {event.organizer.organizerProfile?.linkedin && (
                      <a
                        href={event.organizer.organizerProfile.linkedin.startsWith("http") ? event.organizer.organizerProfile.linkedin : `https://linkedin.com/in/${event.organizer.organizerProfile.linkedin}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="LinkedIn"
                        className="w-8 h-8 rounded-lg bg-[var(--color-bg-elevated)] border border-border hover:border-border-bright flex items-center justify-center text-text-muted hover:text-text-main transition-colors"
                      >
                        <Linkedin className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Sponsors & Coordinator */}
            {details && <EventSponsorsAndContactSection details={details} />}
          </div>
        </div>

        {/* Related events */}
        {relatedEvents.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-16"
          >
            <h2 className="text-2xl font-bold mb-6 font-[family-name:var(--font-archivo)] normal-case">
              More by {event.organizer.name}
            </h2>
            <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-px-5 -mx-5 px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0 sm:pb-0 sm:overflow-visible sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-5">
              {relatedEvents.map((re, i) => (
                <div key={re.id} className="snap-start shrink-0 w-[78%] sm:w-auto">
                <EventGridCard
                  id={re.id}
                  slug={re.slug}
                  title={re.title}
                  description={re.description}
                  date={re.date}
                  location={re.location}
                  capacity={re.capacity}
                  status={re.status}
                  categoryName={re.category.name}
                  categoryColor={re.category.color}
                  imageUrl={re.images[0]?.url}
                  organizerName={event.organizer.name}
                  registrationCount={re._count.registrations}
                  hideSeats={re.hideSeats}
                  savedCount={0}
                  index={i}
                />
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>

      <RegistrationWizard
        isOpen={isWizardOpen}
        onClose={() => {
          setIsWizardOpen(false);
          router.replace(`/events/${event.slug}`);
          router.refresh();
        }}
        event={event}
        initialProfile={initialProfile}
        quick={!!details?.quickRegister}
      />

      <Footer />

      {lightboxUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Gallery image preview"
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            aria-label="Close preview"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="relative max-w-4xl w-full max-h-[85vh] aspect-video" onClick={(e) => e.stopPropagation()}>
            <Image src={lightboxUrl} alt={event.title} fill className="object-contain" sizes="90vw" />
          </div>
        </div>
      )}

      {/* Mobile: pinned bar with the price and the one action that matters */}
      {(() => {
        const role = (session?.user as { role?: string } | undefined)?.role;
        const free = priceLabel(details) === "Free" || !!details?.payAtVenue; // can register on this site
        const base = "ml-auto shrink-0 rounded-xl px-7 py-3.5 text-[15px] font-semibold touch-manipulation";
        let action: React.ReactNode;
        if (registered) {
          action = <a href="#register-card" className={`btn btn-primary ${base}`}>My ticket</a>;
        } else if (isExpired || isSoldOut || (!externalUrl && (!free || (session && role !== "STUDENT")))) {
          const label = isExpired ? "Expired" : isSoldOut ? "Sold out" : !free ? "Payment soon" : "Students only";
          action = <span className={`${base} bg-card-hover border border-border text-text-faint`}>{label}</span>;
        } else {
          action = <button type="button" onClick={handleRegister} className={`btn btn-primary cursor-pointer ${base}`}>Register</button>;
        }
        return (
          <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 px-5 pt-3 pb-[max(14px,env(safe-area-inset-bottom))] bg-[color-mix(in_srgb,var(--color-background)_92%,transparent)] backdrop-blur-md border-t border-border flex items-center gap-4">
            <div className="min-w-0">
              <div className="text-lg font-bold leading-tight">{priceLabel(details)}</div>
              {!hideSeats && <div className="text-xs text-text-faint">
                {unlimited ? "No seat limit" : isSoldOut ? "Sold out" : `${seatsLeft.toLocaleString()} seats left`}
              </div>}
            </div>
            {action}
          </div>
        );
      })()}
      {/* Space so the pinned bar never covers the footer's last line */}
      <div className="h-20 lg:hidden" aria-hidden />
    </main>
    </MotionConfig>
  );
}

/** Shown when a logged-out visitor taps Register: explains why, then sends them to log in and back here. */
function LoginPrompt({ onClose, onGoogle, emailHref, message }: { onClose: () => void; onGoogle: () => void; emailHref: string; message: string }) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-prompt-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 text-foreground shadow-2xl"
      >
        <h2 id="login-prompt-title" className="text-xl font-bold">Log in to register</h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">{message}</p>
        <div className="mt-6 flex flex-col gap-2.5">
          <button ref={first} type="button" onClick={onGoogle} className="btn-primary cursor-pointer rounded-xl py-3 text-[15px]">
            Continue with Google
          </button>
          <Link href={emailHref} className="rounded-xl border border-border py-3 text-center text-[15px] font-semibold hover:bg-card-hover">
            Log in with email
          </Link>
          <button type="button" onClick={onClose} className="cursor-pointer py-2 text-sm text-[var(--color-text-muted)] hover:text-foreground">
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}

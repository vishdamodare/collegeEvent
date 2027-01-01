"use client";

import { useState } from "react";
import { format } from "date-fns";
import {
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileText,
  Flag,
  Gift,
  Hourglass,
  Mail,
  MapPin,
  Phone,
  PlayCircle,
  Rocket,
  Scale,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trophy,
  UserCheck,
  Video,
} from "lucide-react";
import { EventDescription } from "./EventDescription";

export interface PublicEventDetails {
  externalRegistrationUrl?: string;
  hideSeats?: boolean;
  payAtVenue?: boolean;
  endsAt?: string;
  quickRegister?: boolean;
  end: string | null;
  registrationCloses: string | null;
  venueType: "OFFLINE" | "ONLINE" | "HYBRID";
  address: string;
  googleMapsLink: string;
  platform: string;
  meetingLink: string;
  meetingPassword: string;
  isFree: boolean;
  fee: number;
  tickets: { name: string; price: number; description: string }[];
  refundPolicy: string;
  rules: Record<"eligibility" | "requirements" | "instructions" | "dressCode" | "codeOfConduct" | "judgingCriteria", string>;
  prizes: { title: string; cashPrize?: number; goodies?: string; description?: string }[];
  faqs: { question: string; answer: string }[];
  contact: { name: string; email: string; phone: string };
  contacts?: { name: string; email: string; phone: string }[];
  sponsors: { name: string; category: string; logoUrl: string; websiteUrl: string }[];
  links: { promoVideo: string; brochure: string; rulebook: string };
}

const RULE_META: Record<keyof PublicEventDetails["rules"], { label: string; icon: typeof ShieldCheck }> = {
  eligibility: { label: "Eligibility", icon: UserCheck },
  requirements: { label: "Requirements", icon: CheckCircle2 },
  instructions: { label: "Instructions", icon: BookOpen },
  dressCode: { label: "Dress Code", icon: Sparkles },
  codeOfConduct: { label: "Code of Conduct", icon: ShieldCheck },
  judgingCriteria: { label: "Judging Criteria", icon: Scale },
};

const card = "rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-[0_10px_28px_-18px_rgba(0,0,0,0.75)] transition-all duration-200 hover:border-border-bright";
const fmt = (d: string) => format(new Date(d), "EEE, MMM d · h:mm a");
const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : "");

export function AccentHeading({ title, meta }: { title: string; meta?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="w-1 h-5 rounded-full bg-[var(--color-lime)] shrink-0" aria-hidden />
        <h2 className="text-[17px] sm:text-[19px] font-bold font-[family-name:var(--font-archivo)] normal-case text-text-main leading-tight">
          {title}
        </h2>
      </div>
      {meta && <span className="text-xs sm:text-[13px] font-semibold text-text-muted shrink-0 tabular-nums">{meta}</span>}
    </div>
  );
}

/** Price label for the registration sidebar. */
export function priceLabel(d: PublicEventDetails | null) {
  if (!d || d.isFree) return "Free";
  const prices = [d.fee, ...d.tickets.map((t) => t.price)].filter((p) => p > 0);
  return prices.length ? `₹${Math.min(...prices).toLocaleString("en-IN")}${prices.length > 1 ? " onwards" : ""}` : "Free";
}

export function EventPrizesSection({
  prizes,
  bonusNote,
}: {
  prizes: PublicEventDetails["prizes"];
  bonusNote?: string;
}) {
  if (!prizes.length) return null;
  const totalPool = prizes.reduce((s, p) => s + (Number(p.cashPrize) > 0 ? Number(p.cashPrize) : 0), 0);

  return (
    <section id="prizes" className="space-y-4 scroll-mt-24">
      <AccentHeading
        title="Cash Prizes & Rewards"
        meta={totalPool > 0 ? `(₹${totalPool.toLocaleString("en-IN")} Total)` : undefined}
      />
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
        {prizes.map((p, i) => {
          const isFirst = i === 0;
          const spanTopOnMobile = isFirst && prizes.length % 2 === 1 ? "col-span-2 sm:col-span-1" : "";
          return (
            <div
              key={i}
              className={`rounded-2xl border p-4 sm:p-5 text-center flex flex-col items-center justify-center transition-all hover:-translate-y-0.5 ${spanTopOnMobile} ${
                isFirst
                  ? "border-[color-mix(in_srgb,var(--color-lime)_45%,var(--color-border))] bg-[color-mix(in_srgb,var(--color-lime)_8%,var(--color-card))] shadow-sm"
                  : "border-border bg-card hover:border-border-bright"
              }`}
            >
              <span
                className={`w-10 h-10 rounded-full flex items-center justify-center mb-2.5 ${
                  isFirst
                    ? "bg-[color-mix(in_srgb,var(--color-marigold)_18%,transparent)] text-[var(--color-marigold)]"
                    : "bg-[var(--color-bg-elevated)] border border-border text-text-muted"
                }`}
              >
                {isFirst ? <Trophy className="w-5 h-5" aria-hidden /> : <Award className="w-5 h-5" aria-hidden />}
              </span>
              <p className="text-xs font-semibold text-text-muted break-words">{p.title}</p>
              {Number(p.cashPrize) > 0 && (
                <p className="text-text-main font-anton text-2xl tracking-tight mt-1 tabular-nums">
                  ₹{Number(p.cashPrize).toLocaleString("en-IN")}
                </p>
              )}
              {p.goodies && <p className="text-text-muted text-xs mt-1.5 break-words">{p.goodies}</p>}
              {p.description && <p className="text-text-faint text-[11.5px] mt-1 break-words">{p.description}</p>}
            </div>
          );
        })}
      </div>
      {bonusNote && (
        <div className="rounded-xl border border-border bg-card px-4 py-2.5 text-center text-xs sm:text-[13px] text-text-muted flex items-center justify-center gap-2">
          <Gift className="w-4 h-4 text-[var(--color-lime)] shrink-0" aria-hidden />
          <span>{bonusNote}</span>
        </div>
      )}
    </section>
  );
}

export function EventTimelineSection({
  startDate,
  details: d,
  nowMs = 0,
}: {
  startDate: Date | string;
  details: PublicEventDetails | null;
  nowMs?: number;
}) {
  const startMs = new Date(startDate).getTime();
  const closesMs = d?.registrationCloses ? new Date(d.registrationCloses).getTime() : NaN;
  const endMs = d?.end ? new Date(d.end).getTime() : startMs + 12 * 60 * 60 * 1000;

  const regClosed = !Number.isNaN(closesMs) ? nowMs > closesMs : nowMs > startMs;
  const eventStarted = nowMs >= startMs;
  const eventEnded = nowMs > endMs;

  const steps: {
    label: string;
    sub: string;
    badge?: string;
    state: "done" | "active" | "upcoming";
    icon: typeof CalendarCheck;
  }[] = [
    {
      label: regClosed ? "Registration" : "Registration Opens",
      sub: "",
      badge: !regClosed && !eventStarted && !eventEnded ? "Now" : undefined,
      state: regClosed || eventStarted || eventEnded ? "done" : "active",
      icon: CalendarCheck,
    },
    ...(d?.registrationCloses
      ? [
          {
            label: regClosed ? "Registration Closed" : "Registration Closes",
            sub: fmt(d.registrationCloses),
            badge: regClosed && !eventStarted && !eventEnded ? "Closed" : undefined,
            state: (eventStarted || eventEnded ? "done" : regClosed ? "active" : "upcoming") as
              | "done"
              | "active"
              | "upcoming",
            icon: Hourglass,
          },
        ]
      : []),
    {
      label: "Event Day",
      sub: fmt(new Date(startDate).toISOString()),
      badge: eventStarted && !eventEnded ? "Live Now" : undefined,
      state: eventEnded ? "done" : eventStarted ? "active" : "upcoming",
      icon: Rocket,
    },
    ...(d?.end
      ? [
          {
            label: eventEnded ? "Event Ended" : "Event Ends",
            sub: fmt(d.end),
            badge: eventEnded ? "Ended" : undefined,
            state: (eventEnded ? "active" : "upcoming") as "done" | "active" | "upcoming",
            icon: Flag,
          },
        ]
      : [
          {
            label: "Results",
            sub: "Soon After",
            state: (eventEnded ? "active" : "upcoming") as "done" | "active" | "upcoming",
            icon: Flag,
          },
        ]),
  ];

  return (
    <section id="timeline" className="space-y-4 scroll-mt-24">
      <AccentHeading title="Event Timeline" />
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-[0_10px_28px_-18px_rgba(0,0,0,0.75)]">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-5 sm:gap-3 relative">
          {/* Connecting line on mobile (vertical) and desktop (horizontal) */}
          <div
            aria-hidden
            className="sm:hidden absolute left-[19px] top-5 bottom-5 w-px bg-border"
          />
          <div
            aria-hidden
            className="hidden sm:block absolute top-5 left-[12%] right-[12%] h-px bg-border"
          />
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="relative flex sm:flex-col items-start sm:items-center sm:text-center gap-3.5 sm:gap-2">
                <span
                  className={`relative z-10 w-10 h-10 rounded-full shrink-0 flex items-center justify-center border ${
                    s.state === "active"
                      ? "bg-[color-mix(in_srgb,var(--color-lime)_16%,var(--color-bg-elevated))] border-[var(--color-lime)] text-[var(--color-lime)]"
                      : s.state === "done"
                        ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-500"
                        : "bg-[var(--color-bg-elevated)] border-border text-text-muted"
                  }`}
                >
                  {s.state === "done" ? <CheckCircle2 className="w-4 h-4" aria-hidden /> : <Icon className="w-4 h-4" aria-hidden />}
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-text-main leading-snug">{s.label}</p>
                  {s.sub && <p className="text-[11.5px] text-text-muted mt-0.5 leading-snug">{s.sub}</p>}
                  {s.badge && (
                    <span
                      className={`inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${
                        s.badge === "Ended" || s.badge === "Closed"
                          ? "bg-[var(--color-bg-elevated)] text-text-muted border-border"
                          : "bg-[color-mix(in_srgb,var(--color-lime)_16%,transparent)] text-[var(--color-lime)] border-[color-mix(in_srgb,var(--color-lime)_30%,transparent)]"
                      }`}
                    >
                      {s.badge}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function EventVenueAndTicketsSection({ details: d }: { details: PublicEventDetails }) {
  const hasVenue = Boolean(d.venueType !== "OFFLINE" || d.address || d.googleMapsLink || safeUrl(d.meetingLink));
  const links = [
    { label: "Watch Promo", url: safeUrl(d.links.promoVideo), icon: PlayCircle },
    { label: "Brochure (PDF)", url: safeUrl(d.links.brochure), icon: FileText },
    { label: "Rulebook (PDF)", url: safeUrl(d.links.rulebook), icon: BookOpen },
  ].filter((l) => l.url);

  if (!hasVenue && d.tickets.length === 0 && links.length === 0) return null;

  return (
    <div className="space-y-6">
      {hasVenue && (
        <section className="space-y-3">
          <AccentHeading title="Venue & Access" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            {d.venueType !== "OFFLINE" && (
              <div className={card}>
                <p className="text-text-faint text-xs uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Video className="w-3.5 h-3.5 text-[var(--color-lime)]" aria-hidden /> Mode
                </p>
                <p className="font-semibold text-text-main capitalize">
                  {d.venueType.toLowerCase()}
                  {d.platform && <span className="text-text-muted font-normal"> · {d.platform}</span>}
                </p>
              </div>
            )}
            {(d.address || d.googleMapsLink) && (
              <div className={`${card} ${d.venueType === "OFFLINE" ? "sm:col-span-2" : ""}`}>
                <p className="text-text-faint text-xs uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[var(--color-lime)]" aria-hidden /> Address
                </p>
                {d.address && <p className="text-text-main font-medium break-words">{d.address}</p>}
                {safeUrl(d.googleMapsLink) && (
                  <a
                    href={safeUrl(d.googleMapsLink)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 mt-3 px-3 py-1.5 rounded-lg bg-[color-mix(in_srgb,var(--color-lime)_12%,transparent)] border border-[color-mix(in_srgb,var(--color-lime)_25%,transparent)] text-[var(--color-lime)] text-xs font-bold hover:brightness-95 transition-all"
                  >
                    Open in Google Maps <ExternalLink className="w-3.5 h-3.5" aria-hidden />
                  </a>
                )}
              </div>
            )}
            {safeUrl(d.meetingLink) && (
              <div className={`${card} sm:col-span-2`}>
                <p className="text-text-faint text-xs uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Video className="w-3.5 h-3.5 text-[var(--color-lime)]" aria-hidden /> Join Online
                </p>
                <a
                  href={safeUrl(d.meetingLink)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--color-lime)] font-semibold [overflow-wrap:anywhere] hover:underline"
                >
                  {d.meetingLink}
                </a>
                {d.meetingPassword && (
                  <p className="text-text-muted text-xs mt-1.5 break-all">
                    Passcode: <span className="font-mono font-semibold text-text-main">{d.meetingPassword}</span>
                  </p>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {d.tickets.length > 0 && (
        <section className="space-y-3">
          <AccentHeading title="Tickets & Passes" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:[&>*:last-child:nth-child(odd)]:col-span-2">
            {d.tickets.map((t, i) => (
              <div key={i} className={`${card} border-l-[3px] border-l-[var(--color-lime)] flex flex-col justify-between gap-2.5`}>
                <div className="flex items-start justify-between gap-3">
                  <p className="font-bold text-text-main min-w-0 break-words flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg shrink-0 flex items-center justify-center bg-[color-mix(in_srgb,var(--color-lime)_12%,var(--color-bg-elevated))] text-[var(--color-lime)]">
                      <Ticket className="w-3.5 h-3.5" aria-hidden />
                    </span>
                    <span>{t.name}</span>
                  </p>
                  <span className="shrink-0 px-2.5 py-1 rounded-full text-xs font-bold bg-[color-mix(in_srgb,var(--color-lime)_14%,transparent)] border border-[color-mix(in_srgb,var(--color-lime)_25%,transparent)] text-[var(--color-lime)] tabular-nums">
                    {t.price > 0 ? `₹${t.price.toLocaleString("en-IN")}` : "Free"}
                  </span>
                </div>
                {t.description && <p className="text-text-muted text-xs sm:text-[13px] leading-relaxed break-words">{t.description}</p>}
              </div>
            ))}
          </div>
          {d.refundPolicy && (
            <p className="text-text-faint text-xs break-words rounded-xl bg-[var(--color-bg-elevated)] border border-border px-4 py-2.5">
              <strong className="text-text-muted">Refund policy:</strong> {d.refundPolicy}
            </p>
          )}
        </section>
      )}

      {links.length > 0 && (
        <section className="flex flex-wrap gap-2.5">
          {links.map(({ label, url, icon: Icon }) => (
            <a
              key={label}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-card text-xs sm:text-sm font-semibold text-text-main hover:border-[var(--color-lime)] hover:text-[var(--color-lime)] transition-colors"
            >
              <Icon className="w-4 h-4 text-[var(--color-lime)]" aria-hidden />
              {label}
              <ExternalLink className="w-3.5 h-3.5 text-text-faint" aria-hidden />
            </a>
          ))}
        </section>
      )}
    </div>
  );
}

export function EventRulesSection({ rules: rawRules }: { rules: PublicEventDetails["rules"] }) {
  const keys = (Object.keys(RULE_META) as (keyof typeof RULE_META)[]).filter((k) => rawRules[k]);
  if (!keys.length) return null;

  return (
    <section id="rules" className="space-y-3.5 scroll-mt-24">
      <AccentHeading title="Rules & Guidelines" />
      <div className="space-y-3">
        {keys.map((k) => {
          const meta = RULE_META[k];
          const Icon = meta.icon;
          return (
            <div key={k} className={`${card} space-y-3`}>
              <div className="flex items-center gap-2.5 pb-2.5 border-b border-border/60">
                <span className="w-8 h-8 rounded-xl shrink-0 flex items-center justify-center bg-[color-mix(in_srgb,var(--color-lime)_12%,var(--color-bg-elevated))] border border-[color-mix(in_srgb,var(--color-lime)_22%,transparent)] text-[var(--color-lime)]">
                  <Icon className="w-4 h-4" aria-hidden />
                </span>
                <p className="text-[14px] font-bold text-text-main">{meta.label}</p>
              </div>
              <EventDescription text={rawRules[k]} className="space-y-2 text-[13.5px] text-text-muted leading-relaxed" />
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function EventFaqsSection({ faqs }: { faqs: PublicEventDetails["faqs"] }) {
  const [openFaqs, setOpenFaqs] = useState<Set<number>>(() => new Set());
  if (!faqs.length) return null;

  const toggleFaq = (idx: number) =>
    setOpenFaqs((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });

  return (
    <section id="faqs" className="space-y-3.5 scroll-mt-24">
      <AccentHeading title="FAQs" />
      <div className="space-y-2">
        {faqs.map((f, i) => {
          const isOpen = openFaqs.has(i);
          return (
            <div
              key={i}
              className={`rounded-2xl border bg-card px-4 sm:px-5 py-3.5 sm:py-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-[0_10px_28px_-18px_rgba(0,0,0,0.75)] transition-colors ${
                isOpen ? "border-border-bright" : "border-border hover:border-border-bright"
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleFaq(i)}
                className="w-full cursor-pointer font-semibold text-[13.5px] sm:text-[14px] text-text-main flex items-center justify-between gap-3 text-left"
              >
                <span className="min-w-0 flex items-center gap-2.5 break-words">
                  <span className="text-[11px] font-bold font-mono text-[var(--color-lime)] shrink-0">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span>{f.question}</span>
                </span>
                <span className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center bg-[var(--color-bg-elevated)] border border-border transition-colors ${isOpen ? "border-[var(--color-lime)]/40" : ""}`}>
                  <ChevronDown
                    className={`w-4 h-4 text-text-muted transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-[var(--color-lime)]" : ""
                    }`}
                    aria-hidden
                  />
                </span>
              </button>
              {isOpen && (
                <div className="mt-2.5 pt-2.5 border-t border-border/60">
                  <EventDescription text={f.answer} className="space-y-1.5 text-[13px] text-text-muted leading-relaxed" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function EventSponsorsAndContactSection({ details: d }: { details: PublicEventDetails }) {
  const hasSponsors = d.sponsors.length > 0;
  const contactList =
    d.contacts && d.contacts.length > 0
      ? d.contacts
      : d.contact.name || d.contact.email || d.contact.phone
        ? [d.contact]
        : [];
  const hasContact = contactList.length > 0;
  if (!hasSponsors && !hasContact) return null;

  return (
    <div className="space-y-6">
      {hasSponsors && (
        <section className="space-y-3">
          <AccentHeading title="Sponsors & Partners" />
          <div className="grid grid-cols-2 gap-3">
            {d.sponsors.map((s, i) => {
              const body = (
                <div className="flex flex-col items-start gap-2">
                  {safeUrl(s.logoUrl) && (
                    <div className="h-11 px-2.5 rounded-xl bg-white border border-border/40 flex items-center justify-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={safeUrl(s.logoUrl)} alt={s.name} className="h-7 max-w-[100px] object-contain" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-text-main text-xs sm:text-sm break-words">{s.name}</p>
                    {s.category && <p className="text-text-faint text-[10px] uppercase tracking-wider mt-0.5">{s.category}</p>}
                  </div>
                </div>
              );
              return safeUrl(s.websiteUrl) ? (
                <a key={i} href={safeUrl(s.websiteUrl)} target="_blank" rel="noopener noreferrer" className={`${card} hover:border-[var(--color-lime)]`}>
                  {body}
                </a>
              ) : (
                <div key={i} className={card}>{body}</div>
              );
            })}
          </div>
        </section>
      )}

      {hasContact && (
        <section className="space-y-3">
          <AccentHeading title={contactList.length > 1 ? "Event Coordinators" : "Event Coordinator"} />
          <div className="space-y-3">
            {contactList.map((c, idx) => (
              <div key={idx} className={`${card} text-[13px] space-y-3`}>
                {c.name && (
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center bg-[color-mix(in_srgb,var(--color-lime)_12%,var(--color-bg-elevated))] border border-[color-mix(in_srgb,var(--color-lime)_22%,transparent)] text-[var(--color-lime)] font-bold text-xs uppercase">
                      {c.name.trim().slice(0, 2)}
                    </span>
                    <p className="font-bold text-text-main text-sm break-words">{c.name}</p>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {c.email && (
                    <a
                      href={`mailto:${c.email}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-bg-elevated)] border border-border text-xs font-semibold text-text-main hover:border-[var(--color-lime)] hover:text-[var(--color-lime)] transition-colors break-all"
                    >
                      <Mail className="w-3.5 h-3.5 text-[var(--color-lime)] shrink-0" aria-hidden />
                      {c.email}
                    </a>
                  )}
                  {c.phone &&
                    c.phone
                      .split(/[\/,]/)
                      .map((p) => p.trim())
                      .filter(Boolean)
                      .map((phone) => (
                        <a
                          key={phone}
                          href={`tel:${phone.replace(/\s+/g, "")}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-bg-elevated)] border border-border text-xs font-semibold text-text-main hover:border-[var(--color-lime)] hover:text-[var(--color-lime)] transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5 text-[var(--color-lime)] shrink-0" aria-hidden />
                          {phone}
                        </a>
                      ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export function EventExtraDetails({ details: d }: { details: PublicEventDetails }) {
  return (
    <div className="space-y-8">
      <EventPrizesSection prizes={d.prizes} />
      <EventVenueAndTicketsSection details={d} />
      <EventRulesSection rules={d.rules} />
      <EventFaqsSection faqs={d.faqs} />
      <EventSponsorsAndContactSection details={d} />
    </div>
  );
}

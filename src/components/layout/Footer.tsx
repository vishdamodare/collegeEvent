"use client";

import Link from "next/link";
import Image from "next/image";
import { WhatsAppCard } from "@/components/shared/WhatsAppCard";
import { ChristmasFooterDecoration, ChristmasTree, SantaHat } from "@/components/shared/ChristmasIcons";
import { NewYearFirework, NewYearFooterDecoration, NewYearSparkBadge } from "@/components/shared/NewYearIcons";
import { useNewYearState } from "@/lib/use-new-year-state";
import { OFFICIAL_EMAILS } from "@/lib/contact-emails";

export function Footer() {
  const { unlocked: isNewYear } = useNewYearState();

  return (
    <footer id="footer" className="relative overflow-hidden border-t border-[var(--color-border)] pt-14 sm:pt-[80px] pb-[30px]">
      {isNewYear ? <NewYearFooterDecoration /> : <ChristmasFooterDecoration />}
      <div className="relative z-[1] max-w-[1360px] mx-auto px-4 sm:px-10">
        <WhatsAppCard className="mb-12 sm:mb-[60px]" />

        <div className="grid grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] gap-x-6 gap-y-10 mb-10 sm:mb-[60px]">
          
          {/* Brand Col */}
          <div className="col-span-2 lg:col-span-1">
            <Link href="/" className="inline-flex items-center gap-[10px] font-archivo font-bold text-[19px]">
              <span className="relative inline-flex items-center justify-center">
                <Image src="/logo-mark.png" alt="CollegeEvent logo" width={30} height={30} className="logo-mark w-[30px] h-[30px]" />
                {isNewYear ? (
                  <NewYearSparkBadge className="w-3.5 h-3.5 absolute -top-1.5 -right-2" />
                ) : (
                  <SantaHat className="w-5 h-4 absolute -top-2.5 -right-2 rotate-12" />
                )}
              </span>
              CollegeEvent
            </Link>
            <p className="text-[var(--color-text-faint)] text-[14px] my-4 max-w-[280px] leading-[1.6]">
              Upcoming college fests, hackathons, and competitions across India.
            </p>
            {isNewYear ? (
              <div className="mt-3 inline-flex items-center gap-3 rounded-2xl border border-[var(--color-border-bright)] bg-[var(--color-card)] px-3.5 py-2 shadow-sm">
                <NewYearFirework className="w-8 h-8 shrink-0" />
                <div>
                  <span className="block text-[12px] font-bold text-[var(--color-text-main)] leading-tight">
                    New Year &rsquo;27 Edition
                  </span>
                  <span className="block text-[11px] text-[var(--color-text-faint)]">
                    2027 Campus Season
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-3 flex items-center gap-3">
                <ChristmasTree className="w-10 h-12 shrink-0" />
                <span className="text-[12.5px] text-[var(--color-text-muted)] font-medium">
                  Winter Fest &rsquo;26 Edition
                </span>
              </div>
            )}
          </div>

          {/* Links Cols */}
          <div className="flex flex-col">
            <h5 className="text-[13px] tracking-[.06em] uppercase text-[var(--color-text-faint)] mb-[18px]">Explore</h5>
            <Link href="/events" className="text-[14.5px] text-[var(--color-text-muted)] mb-[13px] hover:text-[var(--color-text-main)] transition-colors">Events</Link>
            <Link href="/communities" className="text-[14.5px] text-[var(--color-text-muted)] mb-[13px] hover:text-[var(--color-text-main)] transition-colors">Communities</Link>
            <Link href="/my-communities" className="text-[14.5px] text-[var(--color-text-muted)] mb-[13px] hover:text-[var(--color-text-main)] transition-colors">My Communities</Link>
            <Link href="/colleges" className="text-[14.5px] text-[var(--color-text-muted)] mb-[13px] hover:text-[var(--color-text-main)] transition-colors">Colleges</Link>
            {/* Landing pages (src/lib/seo-topics.ts): crawlable entry points for the most-searched event types */}
            {[
              ["/college-events/hackathons", "Hackathons"],
              ["/college-events/technical", "Technical events"],
              ["/college-events/cultural-fests", "Cultural fests"],
              ["/college-events/competitions", "Competitions"],
              ["/college-events/mumbai", "Events in Mumbai"],
            ].map(([href, label]) => (
              <Link key={href} href={href} className="text-[14.5px] text-[var(--color-text-muted)] mb-[13px] hover:text-[var(--color-text-main)] transition-colors">{label}</Link>
            ))}
          </div>

          <div className="flex flex-col">
            <h5 className="text-[13px] tracking-[.06em] uppercase text-[var(--color-text-faint)] mb-[18px]">Company</h5>
            <Link href="/#about" className="text-[14.5px] text-[var(--color-text-muted)] mb-[13px] hover:text-[var(--color-text-main)] transition-colors">About</Link>
          </div>

          <div className="col-span-2 lg:col-span-1 flex flex-col">
            <h5 className="text-[13px] tracking-[.06em] uppercase text-[var(--color-text-faint)] mb-[18px]">Support</h5>
            <Link href="/#contact" className="text-[14.5px] text-[var(--color-text-muted)] mb-[13px] hover:text-[var(--color-text-main)] transition-colors">Contact</Link>
            <Link href="/organizer" className="text-[14.5px] text-[var(--color-text-muted)] mb-[13px] hover:text-[var(--color-text-main)] transition-colors">Organizer login</Link>
            <a href="https://www.instagram.com/college.event.in?cnvx=d3psZjB4azY4MXMx" target="_blank" rel="noopener noreferrer" className="text-[14.5px] text-[var(--color-text-muted)] mb-[13px] hover:text-[var(--color-text-main)] transition-colors">Instagram</a>
            <a href="https://www.linkedin.com/company/collage-event/posts/?feedView=all" target="_blank" rel="noopener noreferrer" className="text-[14.5px] text-[var(--color-text-muted)] mb-[16px] hover:text-[var(--color-text-main)] transition-colors">LinkedIn</a>

            <div className="pt-3 border-t border-[var(--color-border)] flex flex-col gap-2">
              {OFFICIAL_EMAILS.map((item) => (
                <div key={item.key} className="text-[13px] leading-snug">
                  <span className="text-[var(--color-text-faint)]">{item.label}: </span>
                  <a
                    href={`mailto:${item.email}`}
                    className="text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors break-all"
                  >
                    {item.email}
                  </a>
                </div>
              ))}
            </div>
          </div>

        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pt-[26px] border-t border-[var(--color-border)] text-[13px] text-[var(--color-text-faint)] gap-4">
          <span className="inline-flex items-center gap-2">
            © {isNewYear ? "2027" : "2026"} CollegeEvent
            <span aria-hidden>·</span>
            <span className="text-[var(--color-text-muted)] font-medium">
              {isNewYear ? "New Year Edition" : "Holiday Edition"}
            </span>
          </span>
          <a href="mailto:contact@collegeevent.in" className="hover:text-[var(--color-text-main)] transition-colors break-all">
            contact@collegeevent.in
          </a>
        </div>
      </div>
    </footer>
  );
}

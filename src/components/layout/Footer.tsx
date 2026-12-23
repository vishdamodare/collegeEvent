import Link from "next/link";
import Image from "next/image";
import { WhatsAppCard } from "@/components/shared/WhatsAppCard";
import { CHRISTMAS_THEME_ENABLED } from "@/lib/seasonal-theme";

export function Footer() {
  return (
    <footer id="footer" className="relative overflow-hidden border-t border-[var(--color-border)] pt-14 sm:pt-[80px] pb-[30px]">
      {CHRISTMAS_THEME_ENABLED && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#D6B875]/45 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_70%_at_50%_100%,rgba(22,75,55,0.12),transparent_70%),radial-gradient(40%_50%_at_15%_100%,rgba(230,41,53,0.06),transparent_70%)]"
          />
        </>
      )}
      <div className="relative z-[1] max-w-[1360px] mx-auto px-4 sm:px-10">
        <WhatsAppCard className="mb-12 sm:mb-[60px]" />

        <div className="grid grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] gap-x-6 gap-y-10 mb-10 sm:mb-[60px]">
          
          {/* Brand Col */}
          <div className="col-span-2 lg:col-span-1">
            <Link href="/" className="flex items-center gap-[10px] font-archivo font-bold text-[19px]">
              <Image src="/logo-mark.png" alt="CollegeEvent logo" width={30} height={30} className="logo-mark w-[30px] h-[30px]" />
              CollegeEvent
            </Link>
            <p className="text-[var(--color-text-faint)] text-[14px] my-4 max-w-[280px] leading-[1.6]">
              Upcoming college fests, hackathons, and competitions across India.
            </p>
          </div>

          {/* Links Cols */}
          <div className="flex flex-col">
            <h5 className="text-[13px] tracking-[.06em] uppercase text-[var(--color-text-faint)] mb-[18px]">Explore</h5>
            <Link href="/events" className="text-[14.5px] text-[var(--color-text-muted)] mb-[13px] hover:text-[var(--color-text-main)] transition-colors">Events</Link>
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

          <div className="flex flex-col">
            <h5 className="text-[13px] tracking-[.06em] uppercase text-[var(--color-text-faint)] mb-[18px]">Support</h5>
            <Link href="/#contact" className="text-[14.5px] text-[var(--color-text-muted)] mb-[13px] hover:text-[var(--color-text-main)] transition-colors">Contact</Link>
            <Link href="/organizer" className="text-[14.5px] text-[var(--color-text-muted)] mb-[13px] hover:text-[var(--color-text-main)] transition-colors">Organizer login</Link>
            <a href="mailto:supportcollegeevents@gmail.com" className="text-[14.5px] text-[var(--color-text-muted)] mb-[13px] hover:text-[var(--color-text-main)] transition-colors break-all">supportcollegeevents@gmail.com</a>
            <a href="https://www.instagram.com/College.events.in" target="_blank" rel="noopener noreferrer" className="text-[14.5px] text-[var(--color-text-muted)] mb-[13px] hover:text-[var(--color-text-main)] transition-colors">Instagram</a>
            <a href="https://www.linkedin.com/company/collage-event/posts/?feedView=all" target="_blank" rel="noopener noreferrer" className="text-[14.5px] text-[var(--color-text-muted)] mb-[13px] hover:text-[var(--color-text-main)] transition-colors">LinkedIn</a>
          </div>

        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pt-[26px] border-t border-[var(--color-border)] text-[13px] text-[var(--color-text-faint)] gap-4">
          <span className="inline-flex items-center gap-2">
            © 2026 CollegeEvent
            {CHRISTMAS_THEME_ENABLED && (
              <>
                <span aria-hidden>·</span>
                <span className="text-[var(--color-text-muted)] font-medium">Holiday Edition</span>
              </>
            )}
          </span>
          <a href="mailto:supportcollegeevents@gmail.com" className="hover:text-[var(--color-text-main)] transition-colors">
            supportcollegeevents@gmail.com
          </a>
        </div>
      </div>
    </footer>
  );
}

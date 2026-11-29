import Link from "next/link";
import Image from "next/image";

export function Footer() {
  return (
    <footer id="footer" className="border-t border-[var(--color-border)] pt-14 sm:pt-[80px] pb-[30px]">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-10">
        {/* WhatsApp community call-out */}
        <a
          href="https://chat.whatsapp.com/E0tj3teiSa078GAKG4ZldF"
          target="_blank"
          rel="noopener noreferrer"
          className="group mb-12 sm:mb-[60px] flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-7 rounded-3xl border border-[#25D366]/30 bg-gradient-to-br from-[#25D366]/15 via-[#25D366]/[0.06] to-transparent p-6 sm:p-8 transition hover:border-[#25D366]/60 hover:shadow-[0_12px_40px_-12px_rgba(37,211,102,0.45)]"
        >
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#25D366] text-white shadow-[0_8px_24px_-8px_rgba(37,211,102,0.8)] transition group-hover:scale-105">
            <svg aria-hidden viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><path d="M12.04 2a9.9 9.9 0 0 0-8.46 15.04L2 22l5.1-1.34A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3.03.8.81-2.95-.2-.31a8.2 8.2 0 1 1 6.92 3.79Zm4.5-6.14c-.25-.12-1.46-.72-1.69-.8-.23-.08-.39-.12-.56.13-.16.25-.64.8-.78.96-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.15-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.13-.56-1.35-.77-1.85-.2-.48-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07s.89 2.4 1.01 2.57c.13.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.55.1.47-.07 1.46-.6 1.66-1.17.2-.58.2-1.07.14-1.17-.06-.1-.23-.17-.48-.29Z" /></svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-archivo font-bold text-[20px] sm:text-[24px] leading-tight text-[var(--color-text-main)]">Join our WhatsApp community</span>
            <span className="mt-1 block text-[14.5px] text-[var(--color-text-muted)]">Get new events, deadlines and campus updates first, straight on WhatsApp.</span>
          </span>
          <span className="inline-flex items-center justify-center gap-2 self-start sm:self-auto rounded-full bg-[#25D366] px-6 py-3 text-[15px] font-bold text-[#06361b] transition group-hover:brightness-95 group-hover:gap-3">
            Join now <span aria-hidden>→</span>
          </span>
        </a>

        <div className="grid grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] gap-x-6 gap-y-10 mb-10 sm:mb-[60px]">
          
          {/* Brand Col */}
          <div className="col-span-2 lg:col-span-1">
            <Link href="/" className="flex items-center gap-[10px] font-archivo font-bold text-[19px]">
              <Image src="/logo-mark.png" alt="CollegeEvent logo" width={30} height={30} className="logo-mark w-[30px] h-[30px]" />
              CollegeEvent
            </Link>
            <p className="text-[var(--color-text-faint)] text-[14px] my-4 max-w-[280px] leading-[1.6]">
              The platform where students discover, register for, and live campus life across every university.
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
            <a href="https://www.linkedin.com/in/collage-events-67b194452" target="_blank" rel="noopener noreferrer" className="text-[14.5px] text-[var(--color-text-muted)] mb-[13px] hover:text-[var(--color-text-main)] transition-colors">LinkedIn</a>
          </div>

        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pt-[26px] border-t border-[var(--color-border)] text-[13px] text-[var(--color-text-faint)] gap-4">
          <span>© 2026 CollegeEvent. Made for every campus.</span>
          <span>Built for students, by students.</span>
        </div>
      </div>
    </footer>
  );
}

import Image from "next/image";

export const WHATSAPP_URL = "https://chat.whatsapp.com/E0tj3teiSa078GAKG4ZldF";

export function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden className={className} viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><path d="M12.04 2a9.9 9.9 0 0 0-8.46 15.04L2 22l5.1-1.34A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3.03.8.81-2.95-.2-.31a8.2 8.2 0 1 1 6.92 3.79Zm4.5-6.14c-.25-.12-1.46-.72-1.69-.8-.23-.08-.39-.12-.56.13-.16.25-.64.8-.78.96-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.15-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.13-.56-1.35-.77-1.85-.2-.48-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07s.89 2.4 1.01 2.57c.13.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.55.1.47-.07 1.46-.6 1.66-1.17.2-.58.2-1.07.14-1.17-.06-.1-.23-.17-.48-.29Z" /></svg>
  );
}

/** "Join our WhatsApp community" call-out; className sets the outer spacing where it is placed. */
export function WhatsAppCard({ className = "" }: { className?: string }) {
  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`group relative block overflow-hidden rounded-[24px] sm:rounded-[28px] border border-[#25D366]/30 bg-gradient-to-br from-[#25D366]/[0.09] via-[var(--color-card)] to-[var(--color-card)] transition-all duration-300 hover:border-[#25D366]/60 hover:shadow-[0_16px_40px_-16px_rgba(37,211,102,0.28)] ${className}`}
    >
      <div className="grid grid-cols-1 md:grid-cols-[1fr_290px] lg:grid-cols-[1fr_360px] items-center gap-6 md:gap-8 p-5 sm:p-8">
        {/* Left: Copy & CTA */}
        <div className="min-w-0 space-y-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-[#25D366] text-white shadow-sm transition-transform duration-300 group-hover:scale-105">
              <WhatsAppIcon className="w-6 h-6 sm:w-7 sm:h-7" />
            </span>
            <span className="inline-flex items-center rounded-full border border-[#25D366]/30 bg-[#25D366]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#15803d] dark:text-[#25D366]">
              WhatsApp Community
            </span>
          </div>

          <div className="space-y-1.5">
            <h3 className="font-archivo font-bold text-[22px] sm:text-[26px] lg:text-[28px] leading-[1.15] text-[var(--color-text-main)]">
              Join our WhatsApp community
            </h3>
            <p className="text-[14px] sm:text-[15px] text-[var(--color-text-muted)] max-w-[520px] leading-relaxed">
              Get new events, deadlines and campus updates first, straight on WhatsApp.
            </p>
          </div>

          <div className="pt-1">
            <span className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3 text-[14.5px] sm:text-[15px] font-bold text-[#052e16] shadow-sm transition-all group-hover:brightness-95 group-hover:gap-3">
              Join now <span aria-hidden>→</span>
            </span>
          </div>
        </div>

        {/* Right: Framed Illustration */}
        <div className="rounded-2xl bg-white p-2.5 sm:p-3 border border-black/10 shadow-sm overflow-hidden">
          <Image
            src="/images/whatsapp-join-us.webp"
            alt="Join Us! Together we can make everything better."
            width={1684}
            height={1156}
            className="w-full h-auto object-contain transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </div>
      </div>
    </a>
  );
}

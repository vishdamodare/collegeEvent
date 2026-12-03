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
      className={`group flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-7 rounded-3xl border border-[#25D366]/30 bg-gradient-to-br from-[#25D366]/15 via-[#25D366]/[0.06] to-transparent p-6 sm:p-8 transition hover:border-[#25D366]/60 hover:shadow-[0_12px_40px_-12px_rgba(37,211,102,0.45)] ${className}`}
    >
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#25D366] text-white shadow-[0_8px_24px_-8px_rgba(37,211,102,0.8)] transition group-hover:scale-105">
        <WhatsAppIcon />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-archivo font-bold text-[20px] sm:text-[24px] leading-tight text-[var(--color-text-main)]">Join our WhatsApp community</span>
        <span className="mt-1 block text-[14.5px] text-[var(--color-text-muted)]">Get new events, deadlines and campus updates first, straight on WhatsApp.</span>
      </span>
      <span className="inline-flex items-center justify-center gap-2 self-start sm:self-auto rounded-full bg-[#25D366] px-6 py-3 text-[15px] font-bold text-[#06361b] transition group-hover:brightness-95 group-hover:gap-3">
        Join now <span aria-hidden>→</span>
      </span>
    </a>
  );
}

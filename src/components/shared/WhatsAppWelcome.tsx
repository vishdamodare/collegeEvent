"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { WHATSAPP_URL, WhatsAppIcon } from "@/components/shared/WhatsAppCard";

/**
 * Slides up once after a student signs in, inviting them to the WhatsApp community.
 * Shown once per user per browser (localStorage); the whole card is the link. Never on admin consoles or auth pages.
 */
export function WhatsAppWelcome() {
  const { data: session } = authClient.useSession();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const uid = session?.user?.id;
  const role = (session?.user as { role?: string } | undefined)?.role;
  const blocked = /^\/(admin|superadmin|login|signup|auth|auth-callback|pending-approval)/.test(pathname);
  const key = uid ? `ce-wa-seen-${uid}` : null;

  useEffect(() => {
    if (!key || blocked || role !== "STUDENT") return;
    const t = setTimeout(() => {
      try { if (!localStorage.getItem(key)) setOpen(true); } catch {}
    }, 2500);
    return () => clearTimeout(t);
  }, [key, blocked, role]);

  const close = () => {
    setOpen(false);
    try { if (key) localStorage.setItem(key, "1"); } catch {}
  };

  return <WhatsAppWelcomeView open={open} onClose={close} />;
}

/** The card itself, separate from the "when to show" rules so it can be previewed on its own. */
export function WhatsAppWelcomeView({ open, onClose: close }: { open: boolean; onClose: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-label="Join our WhatsApp community"
          initial={{ opacity: 0, y: 40, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 30 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
          className="fixed z-[80] inset-x-3 bottom-3 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[390px] pb-[env(safe-area-inset-bottom)]"
        >
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={close}
            className="group relative block overflow-hidden rounded-3xl border border-[#25D366]/40 bg-[#0B1F14] p-5 pr-12 shadow-[0_20px_60px_-10px_rgba(37,211,102,0.5)] transition hover:border-[#25D366]/80"
          >
            <span aria-hidden className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-[#25D366]/25 blur-3xl" />
            <span className="relative flex items-start gap-4">
              <span className="relative flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[#25D366] text-white">
                <span aria-hidden className="absolute inset-0 animate-ping rounded-2xl bg-[#25D366]/40 motion-reduce:hidden" />
                <WhatsAppIcon className="relative" />
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] font-bold tracking-[0.18em] text-[#25D366]">WELCOME TO COLLEGEEVENT 🎉</span>
                <span className="mt-1 block font-archivo text-lg font-bold leading-snug text-white">Join our WhatsApp community</span>
                <span className="mt-1 block text-[13.5px] leading-snug text-white/70">Be first to hear about new events, deadlines and campus updates.</span>
              </span>
            </span>
            <span className="relative mt-4 flex items-center justify-center gap-2 rounded-full bg-[#25D366] py-3 text-[15px] font-bold text-[#06361b] transition group-hover:brightness-95 group-hover:gap-3">
              Join now <span aria-hidden>→</span>
            </span>
          </a>
          <button
            type="button"
            onClick={close}
            aria-label="Dismiss"
            className="absolute right-2.5 top-2.5 flex size-9 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="size-5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { WHATSAPP_URL, WhatsAppIcon } from "@/components/shared/WhatsAppCard";

/**
 * Slides up once for NEW students (account made in the last NEW_USER_DAYS days), inviting them to the WhatsApp community.
 * Shown once per user per browser (localStorage); the whole card is the link. Never on admin consoles or auth pages.
 */
const NEW_USER_DAYS = 3;

export function WhatsAppWelcome() {
  const { data: session } = authClient.useSession();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const uid = session?.user?.id;
  const role = (session?.user as { role?: string } | undefined)?.role;
  const createdAt = session?.user?.createdAt ? new Date(session.user.createdAt).getTime() : 0;
  const blocked = /^\/(admin|superadmin|login|signup|auth|auth-callback|pending-approval)/.test(pathname);
  const key = uid ? `ce-wa-seen-${uid}` : null;

  useEffect(() => {
    const isNew = Date.now() - createdAt < NEW_USER_DAYS * 864e5;
    if (!key || blocked || role !== "STUDENT" || !isNew) return;
    const t = setTimeout(() => {
      try { if (!localStorage.getItem(key)) setOpen(true); } catch {}
    }, 2500);
    return () => clearTimeout(t);
  }, [key, blocked, role, createdAt]);

  const close = () => {
    setOpen(false);
    try { if (key) localStorage.setItem(key, "1"); } catch {}
  };

  return <WhatsAppWelcomeView open={open} onClose={close} />;
}

const PERKS = ["New events", "Deadlines", "Campus buzz"];
const BURST = Array.from({ length: 12 }, (_, i) => i);
const BURST_COLORS = ["#25D366", "#FFD23F", "#FF6B6B", "#4D96FF"];

/** The card itself, separate from the "when to show" rules so it can be previewed on its own. */
export function WhatsAppWelcomeView({ open, onClose: close }: { open: boolean; onClose: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-label="Join our WhatsApp community"
          initial={{ opacity: 0, y: 60, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 240, damping: 20 }}
          className="fixed z-[80] inset-x-3 bottom-3 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[380px] pb-[env(safe-area-inset-bottom)]"
        >
          <div className="overflow-hidden rounded-[28px] bg-white shadow-[0_24px_70px_-12px_rgba(18,140,126,0.55)] ring-1 ring-[#25D366]/30">
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" onClick={close} className="group block">
              {/* Bright banner with floating chat bubbles */}
              <div className="relative overflow-hidden bg-gradient-to-br from-[#2EE371] via-[#25D366] to-[#0E9F6E] px-5 pb-6 pt-5">
                {[["left-[8%] top-3 size-9", 0], ["right-[22%] top-8 size-6", 0.8], ["right-[6%] bottom-3 size-10", 1.6], ["left-[40%] bottom-1 size-5", 2.2]].map(([c, d], i) => (
                  <motion.span
                    key={i}
                    aria-hidden
                    className={`absolute rounded-full rounded-bl-sm bg-white/25 motion-reduce:hidden ${c}`}
                    animate={{ y: [0, -10, 0], rotate: [0, 6, 0] }}
                    transition={{ duration: 3.2, repeat: Infinity, delay: d as number, ease: "easeInOut" }}
                  />
                ))}
                <div className="relative flex items-center gap-4">
                  <span className="relative flex size-16 shrink-0 items-center justify-center">
                    {BURST.map((i) => (
                      <motion.span
                        key={i}
                        aria-hidden
                        className="absolute left-1/2 top-1/2 size-2 rounded-sm motion-reduce:hidden"
                        style={{ background: BURST_COLORS[i % 4] }}
                        initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                        animate={{ x: Math.cos((i / 12) * Math.PI * 2) * 70, y: Math.sin((i / 12) * Math.PI * 2) * 70, opacity: 0, rotate: 300, scale: 0.6 }}
                        transition={{ duration: 1.1, delay: 0.35, ease: "easeOut" }}
                      />
                    ))}
                    <motion.span
                      className="flex size-16 items-center justify-center rounded-2xl bg-white text-[#25D366] shadow-[0_8px_20px_-6px_rgba(0,0,0,0.35)]"
                      initial={{ scale: 0, rotate: -30 }}
                      animate={{ scale: 1, rotate: 0, y: [0, -5, 0] }}
                      transition={{ scale: { type: "spring", stiffness: 300, damping: 12, delay: 0.2 }, rotate: { type: "spring", delay: 0.2 }, y: { duration: 2, repeat: Infinity, delay: 1 } }}
                    >
                      <WhatsAppIcon className="size-9" />
                    </motion.span>
                  </span>
                  <span className="min-w-0 pr-8">
                    <span className="block text-[11px] font-extrabold tracking-[0.16em] text-white/90">WELCOME TO COLLEGEEVENT 🎉</span>
                    <span className="mt-1 block font-archivo text-[22px] font-extrabold leading-[1.1] text-white">Join our WhatsApp community</span>
                  </span>
                </div>
              </div>

              <div className="px-5 pb-1 pt-4">
                <p className="text-[14.5px] leading-snug text-slate-600">Stay tuned! Get updates on what&apos;s happening on campus, before everyone else.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {PERKS.map((p) => (
                    <span key={p} className="rounded-full bg-[#25D366]/12 px-3 py-1 text-[12.5px] font-semibold text-[#0B7A47]">✓ {p}</span>
                  ))}
                </div>
                <motion.span
                  className="mt-4 flex items-center justify-center gap-2 rounded-full bg-[#25D366] py-3.5 text-[16px] font-extrabold text-[#04361B] shadow-[0_10px_24px_-8px_rgba(37,211,102,0.9)] transition group-hover:brightness-95 group-hover:gap-3"
                  animate={{ scale: [1, 1.035, 1] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                >
                  Join now <span aria-hidden>→</span>
                </motion.span>
              </div>
            </a>
            <button type="button" onClick={close} className="block w-full cursor-pointer py-3 text-[13px] font-medium text-slate-400 hover:text-slate-600">
              Maybe later
            </button>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Dismiss"
            className="absolute right-2.5 top-2.5 flex size-9 cursor-pointer items-center justify-center rounded-full bg-black/15 text-white hover:bg-black/25"
          >
            <X className="size-5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

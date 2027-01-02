"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { authClient } from "@/lib/auth-client";

const WhatsAppWelcomeView = dynamic(
  () => import("@/components/shared/WhatsAppWelcomeView").then((m) => m.WhatsAppWelcomeView),
  { ssr: false },
);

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

  if (!open) return null;
  return <WhatsAppWelcomeView open={open} onClose={close} />;
}

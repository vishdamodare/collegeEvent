"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { WifiOff, X } from "lucide-react";
import { useIsOffline } from "@/lib/use-is-offline";
import { OfflineSceneAnimation } from "@/components/shared/OfflineSceneAnimation";

/**
 * Registers the lightweight offline navigation fallback Service Worker
 * and opens the CollegeEvent disconnected ticket overlay when connectivity drops.
 */
export function OfflineMonitor() {
  const router = useRouter();
  const browserOffline = useIsOffline();
  const [forceOnline, setForceOnline] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const isOffline = browserOffline && !forceOnline;

  const handleRecovered = useCallback(() => {
    setForceOnline(true);
    setCollapsed(false);
    toast.success("Back online! Syncing live events…");
    router.refresh();
  }, [router]);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const handleOffline = () => {
      setForceOnline(false);
      setCollapsed(false);
    };

    const handleOnline = () => {
      setForceOnline(false);
      setCollapsed(false);
      toast.success("Internet connection restored");
      router.refresh();
    };

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, [router]);

  if (!isOffline) return null;

  if (collapsed) {
    return (
      <div className="fixed bottom-20 lg:bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 rounded-full border border-[#0A1024]/15 bg-[var(--color-ticket)] px-4 py-2 text-xs font-bold text-[var(--color-ticket-ink)] shadow-2xl">
        <WifiOff className="h-3.5 w-3.5 text-[#DC2229] shrink-0" />
        <span>Internet is off</span>
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="rounded-full bg-[#DC2229] px-2.5 py-0.5 text-[11px] font-bold text-white cursor-pointer"
        >
          Open
        </button>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Your internet is off"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
    >
      <div className="relative w-full max-w-[440px] my-auto">
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          aria-label="Dismiss offline overlay"
          className="absolute right-3 -top-11 rounded-full bg-white/10 p-2 text-white/80 hover:bg-white/20 hover:text-white transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <OfflineSceneAnimation
          onRecovered={handleRecovered}
          onDismiss={() => setCollapsed(true)}
        />
      </div>
    </div>
  );
}

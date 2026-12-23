"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { PageLoadingAnimation, type LoadingPanelVariant } from "@/components/shared/PageLoadingAnimation";
import { useIsOffline } from "@/lib/use-is-offline";

function normalizePath(path: string) {
  return path === "/home-live" ? "/" : path;
}

function panelForPath(path: string): LoadingPanelVariant | "public" {
  if (path.startsWith("/superadmin")) return "superadmin";
  if (path.startsWith("/admin")) return "organizer";
  if (path.startsWith("/dashboard")) return "student";
  return "public";
}

/**
 * Shows an animated top progress beam immediately on internal link clicks,
 * and fades in the CollegeEvent loading pass if navigation takes > 260ms.
 * Tracks `fromUrl` so server redirects (e.g. /dashboard -> /login or /superadmin)
 * clear the overlay immediately instead of staying stuck on target mismatch.
 */
export function RouteTransitionLoader() {
  const pathname = normalizePath(usePathname() || "/");
  const searchParams = useSearchParams();
  const isOffline = useIsOffline();
  const currentUrl = `${pathname}${searchParams?.toString() ? `?${searchParams.toString()}` : ""}`;

  const [pendingNav, setPendingNav] = useState<{ from: string; to: string } | null>(null);
  const [showOverlay, setShowOverlay] = useState(false);
  const overlayTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (overlayTimerRef.current) {
      window.clearTimeout(overlayTimerRef.current);
      overlayTimerRef.current = null;
    }
    if (safetyTimerRef.current) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  };

  useEffect(() => {
    const onDocumentClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const anchor = (e.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
        return;
      }

      let resolved: URL;
      try {
        resolved = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (resolved.origin !== window.location.origin) return;

      const target = `${normalizePath(resolved.pathname)}${resolved.search}`;
      const active = `${normalizePath(window.location.pathname)}${window.location.search}`;
      if (target === active) return;

      clearTimers();
      setShowOverlay(false);
      setPendingNav({ from: active, to: target });

      overlayTimerRef.current = window.setTimeout(() => {
        // Keep intra-panel switches (Dashboard, Super Admin, Organizer) inside their layout loading boundaries
        // so the sidebar and mobile bottom pill remain interactive.
        const activePanel = panelForPath(active);
        const targetPanel = panelForPath(target);
        const sameAppShell = activePanel !== "public" && activePanel === targetPanel;
        if (!sameAppShell) {
          setShowOverlay(true);
        }
      }, 260);

      safetyTimerRef.current = window.setTimeout(() => {
        setPendingNav(null);
        setShowOverlay(false);
      }, 8000);
    };

    const onPopState = () => {
      clearTimers();
      setPendingNav(null);
      setShowOverlay(false);
    };

    document.addEventListener("click", onDocumentClick, false);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.removeEventListener("click", onDocumentClick, false);
      window.removeEventListener("popstate", onPopState);
      clearTimers();
    };
  }, []);

  // Once currentUrl moves away from `pendingNav.from` (including server redirects), navigation completed
  const isNavigating =
    !isOffline &&
    pendingNav !== null &&
    pendingNav.from === currentUrl &&
    pendingNav.to !== currentUrl;

  if (!isNavigating) return null;

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-[70] h-[3px] overflow-hidden bg-background/40 pointer-events-none">
        <div className="ce-ink-sheen h-full w-1/3 bg-[var(--color-lime)]" />
      </div>

      {showOverlay && (() => {
        const targetPanel = panelForPath(pendingNav.to);
        const variant: LoadingPanelVariant = targetPanel === "public" ? "student" : targetPanel;
        const overlayLabel =
          variant === "superadmin"
            ? "Opening Platform Admin"
            : variant === "organizer"
              ? "Opening Organizer Desk"
              : "Opening Page";
        return (
          <div className="fixed inset-0 z-[65] bg-background/95 backdrop-blur-md transition-opacity duration-200 pointer-events-none">
            <PageLoadingAnimation variant={variant} label={overlayLabel} />
          </div>
        );
      })()}
    </>
  );
}

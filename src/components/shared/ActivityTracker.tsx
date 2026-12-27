"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { authClient } from "@/lib/auth-client";

const CLIENT_PING_THROTTLE_MS = 5 * 60 * 1000; // match 5-min server write window so idle tabs let Neon scale to zero
const TAB_TTL_MS = 6 * 60 * 1000;

function readTabs(key: string): Record<string, number> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    const now = Date.now();
    const fresh: Record<string, number> = {};
    for (const [id, exp] of Object.entries(parsed)) {
      if (typeof exp === "number" && exp > now) fresh[id] = exp;
    }
    return fresh;
  } catch {
    return {};
  }
}

function writeTabs(key: string, tabs: Record<string, number>) {
  try {
    if (Object.keys(tabs).length === 0) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(tabs));
  } catch {}
}

/**
 * Tracks visits and instant live presence for signed-in users:
 * - Pings `/api/activity/track` immediately on open/resume and every 45s while visible.
 * - Registers this tab in localStorage so closing one tab doesn't mark a user offline if
 *   another visible tab is open.
 * - Fires `navigator.sendBeacon("/api/activity/leave")` the instant the last visible tab
 *   is hidden or closed so Super Admin sees the user go offline within ~1 second.
 */
export function ActivityTracker() {
  const { data: session } = authClient.useSession();
  const pathname = usePathname() || "/";
  const userId = session?.user?.id;
  const inFlight = useRef(false);
  const tabIdRef = useRef<string>("");

  useEffect(() => {
    if (!tabIdRef.current) {
      tabIdRef.current =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }
  }, []);

  useEffect(() => {
    if (!userId) return;

    const pingKey = `ce-activity-ping-${userId}`;
    const tabsKey = `ce-visible-tabs-${userId}`;
    const myTabId = tabIdRef.current || `${Date.now()}`;
    let sentLeave = false;

    const markTabVisible = () => {
      const tabs = readTabs(tabsKey);
      tabs[myTabId] = Date.now() + TAB_TTL_MS;
      writeTabs(tabsKey, tabs);
    };

    const removeTabAndMaybeLeave = () => {
      const tabs = readTabs(tabsKey);
      delete tabs[myTabId];
      writeTabs(tabsKey, tabs);
      if (Object.keys(tabs).length === 0 && !sentLeave) {
        sentLeave = true;
        try {
          localStorage.removeItem(pingKey);
        } catch {}
        if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
          navigator.sendBeacon("/api/activity/leave", new Blob(["{}"], { type: "application/json" }));
        } else {
          fetch("/api/activity/leave", { method: "POST", keepalive: true }).catch(() => {});
        }
      }
    };

    const maybePing = (force = false) => {
      if (inFlight.current || document.visibilityState === "hidden") return;
      markTabVisible();
      if (!force) {
        try {
          const last = Number(localStorage.getItem(pingKey) || "0");
          if (Number.isFinite(last) && Date.now() - last < CLIENT_PING_THROTTLE_MS) return;
        } catch {}
      }

      sentLeave = false;
      inFlight.current = true;
      fetch("/api/activity/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: pathname }),
        keepalive: true,
      })
        .then((res) => {
          if (res.ok) {
            try {
              localStorage.setItem(pingKey, String(Date.now()));
            } catch {}
          }
        })
        .catch(() => {})
        .finally(() => {
          inFlight.current = false;
        });
    };

    if (document.visibilityState === "visible") {
      maybePing(false);
    }

    const interval = setInterval(() => maybePing(false), CLIENT_PING_THROTTLE_MS);
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        maybePing(sentLeave);
      } else {
        removeTabAndMaybeLeave();
      }
    };
    const onPageHide = () => {
      removeTabAndMaybeLeave();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [userId, pathname]);

  return null;
}

"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, Compass, Home as HomeIcon, User } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/utils/cn";

const subscribeNoop = () => () => {};

/**
 * Persistent floating pill bottom navigation bar across the primary student tabs
 * (Home, Explore, Campuses, Profile). Adapts to light/dark themes and smoothly
 * minimizes into a compact floating pill while scrolling down.
 */
export function MobileBottomNav() {
  const pathname = usePathname() || "/";
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const { data: session } = authClient.useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const isStaff = role === "ORGANIZER" || role === "SUPER_ADMIN";
  const isAuthenticated = mounted && !!session;

  const [minimized, setMinimized] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    lastY.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastY.current;
      if (y <= 24) {
        setMinimized(false);
      } else if (delta > 6 && y > 40) {
        setMinimized(true);
      } else if (delta < -10) {
        setMinimized(false);
      }
      lastY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  const isHome = pathname === "/" || pathname === "/home-live";
  const isExplore = pathname === "/events" || pathname.startsWith("/college-events");
  const isCampuses = pathname === "/colleges" || pathname.startsWith("/colleges/");
  const isProfile = pathname === "/dashboard" || pathname.startsWith("/dashboard/");

  const visible = isHome || isExplore || isCampuses || isProfile;
  if (!visible) return null;

  const profileHref = isAuthenticated
    ? isStaff
      ? role === "SUPER_ADMIN"
        ? "/superadmin"
        : "/admin/profile"
      : "/dashboard/profile"
    : "/login?callbackUrl=%2Fdashboard%2Fprofile";

  const items = [
    {
      label: "Home",
      href: "/",
      icon: HomeIcon,
      active: isHome,
    },
    {
      label: "Explore",
      href: "/events",
      icon: Compass,
      active: isExplore,
    },
    {
      label: "Campuses",
      href: "/colleges",
      icon: Building2,
      active: isCampuses,
    },
    {
      label: "Profile",
      href: profileHref,
      icon: User,
      active: isProfile,
    },
  ];

  return (
    <>
      <div
        aria-hidden
        className={cn(
          "md:hidden transition-[height] duration-300 ease-[var(--ease-custom)]",
          minimized ? "h-[calc(4.25rem+env(safe-area-inset-bottom))]" : "h-[calc(5.25rem+env(safe-area-inset-bottom))]"
        )}
      />
      <div className="md:hidden fixed bottom-[max(12px,env(safe-area-inset-bottom))] inset-x-4 z-[60] flex justify-center pointer-events-none">
        <nav
          aria-label="Mobile navigation"
          className={cn(
            "pointer-events-auto w-full rounded-full border border-[var(--color-border-bright)] bg-[color-mix(in_srgb,var(--color-bg-elevated)_92%,transparent)] backdrop-blur-xl shadow-[0_14px_38px_-10px_rgba(0,0,0,0.45)] transition-all duration-300 ease-[var(--ease-custom)]",
            minimized ? "max-w-[260px] p-1" : "max-w-[420px] p-1.5"
          )}
        >
          <div
            className={cn(
              "grid grid-cols-4 items-center transition-[height] duration-300 ease-[var(--ease-custom)]",
              minimized ? "h-[42px]" : "h-[54px]"
            )}
          >
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-label={item.label}
                  aria-current={item.active ? "page" : undefined}
                  onClick={(e) => {
                    if (item.active && item.href === "/") {
                      e.preventDefault();
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  }}
                  className={cn(
                    "h-full flex flex-col items-center justify-center rounded-full touch-manipulation transition-all duration-200",
                    minimized ? "gap-0" : "gap-0.5",
                    item.active
                      ? "bg-[color-mix(in_srgb,var(--color-text-main)_11%,transparent)] ring-1 ring-[var(--color-border)] text-[var(--color-text-main)] font-bold"
                      : "text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] font-medium"
                  )}
                >
                  <Icon
                    className={cn(
                      "w-[19px] h-[19px] transition-transform",
                      item.active && "stroke-[2.3]"
                    )}
                    aria-hidden
                  />
                  <span
                    className={cn(
                      "text-[11px] leading-tight transition-all duration-200 overflow-hidden",
                      minimized ? "max-h-0 opacity-0" : "max-h-4 opacity-100"
                    )}
                  >
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </>
  );
}

"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Building2, Compass, Home as HomeIcon, User, Users } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { FloatingMobileNavPill } from "@/components/layout/FloatingMobileNavPill";

const subscribeNoop = () => () => {};

/**
 * Floating mobile bottom pill across student & public routes (Home, Explore, Campuses, Profile).
 * Super Admin and Organizer Admin render their own role-specific bottom nav inside their shells.
 */
export function MobileBottomNav() {
  const pathname = usePathname() || "/";
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const { data: session } = authClient.useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const isStaff = role === "ORGANIZER" || role === "SUPER_ADMIN";
  const isAuthenticated = mounted && !!session;

  const isHome = pathname === "/" || pathname === "/home-live";
  const isExplore = pathname === "/events" || pathname.startsWith("/college-events");
  const isCommunities = pathname === "/communities" || pathname.startsWith("/communities/") || pathname === "/my-communities";
  const isCampuses = pathname === "/colleges" || pathname.startsWith("/colleges/");
  const isStudentDashboard = pathname === "/dashboard" || pathname.startsWith("/dashboard/");

  const visible = isHome || isExplore || isCommunities || isCampuses || isStudentDashboard;
  if (!visible) return null;

  const profileHref = isAuthenticated
    ? isStaff
      ? role === "SUPER_ADMIN"
        ? "/superadmin"
        : "/admin/profile"
      : "/dashboard/profile"
    : "/login?callbackUrl=%2Fdashboard%2Fprofile";

  return (
    <FloatingMobileNavPill
      reserveSpace
      ariaLabel="Mobile navigation"
      items={[
        { label: "Home", href: "/", icon: HomeIcon, active: isHome },
        { label: "Explore", href: "/events", icon: Compass, active: isExplore },
        { label: "Communities", href: "/communities", icon: Users, active: isCommunities },
        { label: "Campuses", href: "/colleges", icon: Building2, active: isCampuses },
        { label: "Profile", href: profileHref, icon: User, active: isStudentDashboard },
      ]}
    />
  );
}

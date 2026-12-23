"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Building2, CalendarDays, Home, ScanLine, Settings, Users } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { FloatingMobileNavPill, type MobilePillTab } from "@/components/layout/FloatingMobileNavPill";
import { can, type TeamLevel } from "@/lib/teamAccess";

interface AdminShellProps {
  children: React.ReactNode;
  profile: {
    name: string;
    email: string;
    college: string;
    department: string;
    position: string;
    logo?: string | null;
  };
  /** What this person may do; the menu only shows what they can use (the server enforces it regardless). */
  level: TeamLevel;
}

export function AdminShell({ children, profile, level }: AdminShellProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const pathname = usePathname() || "/admin";

  // Hide on form pages that place a sticky Publish/Save footer at the bottom on mobile
  const hideBottomPill =
    pathname.startsWith("/admin/events/create") ||
    /^\/admin\/events\/(?:edit\/|[^/]+\/edit)/.test(pathname);

  const mobileTabs: MobilePillTab[] = [
    { label: "Home", href: "/admin", icon: Home, active: pathname === "/admin" },
    { label: "Events", href: "/admin/events", icon: CalendarDays, active: pathname.startsWith("/admin/events") },
    ...(can(level, "attendance")
      ? [{ label: "Check-in", href: "/admin/check-in", icon: ScanLine, active: pathname.startsWith("/admin/check-in") }]
      : []),
    { label: "Participants", href: "/admin/participants", icon: Users, active: pathname.startsWith("/admin/participants") },
    can(level, "college")
      ? { label: "College", href: "/admin/college", icon: Building2, active: pathname.startsWith("/admin/college") }
      : { label: "Settings", href: "/admin/settings", icon: Settings, active: pathname.startsWith("/admin/settings") },
  ];

  return (
    <div className="admin-ui min-h-screen font-archivo overflow-x-clip">
      <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} profile={profile} level={level} />
      <div className="lg:pl-60 min-w-0 flex flex-col min-h-screen">
        <Topbar onToggleSidebar={() => setIsSidebarOpen(true)} level={level} />
        <main className={`flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 ${hideBottomPill ? "pb-8" : "pb-24 md:pb-8"}`}>
          {children}
        </main>
      </div>
      {!hideBottomPill && !isSidebarOpen && (
        <FloatingMobileNavPill
          ariaLabel="Organizer mobile navigation"
          navClassName="border-[var(--desk-line-strong)] bg-[var(--desk)]/95"
          activeClassName="bg-[var(--desk-raised)] ring-1 ring-[var(--desk-line-strong)] text-[var(--ink)] font-bold"
          inactiveClassName="text-[var(--ink-2)] hover:text-[var(--ink)] font-medium"
          items={mobileTabs}
        />
      )}
    </div>
  );
}

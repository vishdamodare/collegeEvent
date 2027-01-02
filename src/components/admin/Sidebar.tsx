"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Award, Building2, CalendarDays, HelpCircle, Home, LogOut, ScanLine, Settings, ShieldCheck, Sparkles, Users, X } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { can, type Perm, type TeamLevel } from "@/lib/teamAccess";

// Organizers do five things; the nav is those five verbs plus the college page and settings. Other admin pages
// (analytics, payments, notifications, support) stay reachable from links where they matter.
const NAV: { href: string; label: string; icon: typeof Home; perm?: Perm }[] = [
  { href: "/admin", label: "Home", icon: Home },
  { href: "/admin/events", label: "Events", icon: CalendarDays },
  { href: "/admin/communities", label: "Communities", icon: Sparkles },
  { href: "/admin/check-in", label: "Check-in", icon: ScanLine, perm: "attendance" },
  { href: "/admin/participants", label: "Participants", icon: Users },
  { href: "/admin/certificates", label: "Certificates", icon: Award, perm: "certificates" },
  { href: "/admin/college", label: "College page", icon: Building2, perm: "college" },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  profile: { name: string; college: string; logo?: string | null };
  level: TeamLevel;
}

export function Sidebar({ isOpen, setIsOpen, profile, level }: SidebarProps) {
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  const initials = (profile.college || profile.name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await authClient.signOut();
    } finally {
      window.location.replace("/login"); // hard nav: router.push keeps cached protected pages after logout
    }
  };

  return (
    <>
      {isOpen && <div className="fixed inset-0 z-[55] bg-black/60 lg:hidden" onClick={() => setIsOpen(false)} aria-hidden />}

      <aside
        aria-label="Organizer navigation"
        className={`fixed inset-y-0 left-0 z-[60] w-[300px] max-w-[86vw] lg:w-60 flex flex-col bg-[var(--desk)] border-r border-[var(--desk-line)] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-16 flex items-center justify-between px-5">
          <Link href="/admin" className="flex items-center gap-2.5" onClick={() => setIsOpen(false)}>
            <Image src="/logo-mark.png" alt="" width={28} height={28} className="logo-mark-on-dark w-7 h-7 shrink-0" priority />
            <span className="font-anton text-[17px] font-bold tracking-tight text-[var(--ink)]">
              College<span className="text-[var(--color-lime)]">Event</span>
            </span>
          </Link>
          <button onClick={() => setIsOpen(false)} aria-label="Close menu" className="lg:hidden p-2 -mr-2 rounded-lg text-[var(--ink-3)] hover:text-[var(--ink)] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 pt-4 space-y-0.5 overflow-y-auto overscroll-contain">
          {NAV.filter((n) => !n.perm || can(level, n.perm)).map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setIsOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`relative flex items-center gap-3 h-11 lg:h-10 px-3 rounded-lg text-[15px] lg:text-[14px] transition-colors ${
                  active ? "bg-[var(--desk-raised)] text-[var(--ink)] font-semibold" : "text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--desk-raised)]/60 font-medium"
                }`}
              >
                {active && <span aria-hidden className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[var(--color-lime)]" />}
                <Icon className={`w-[18px] h-[18px] ${active ? "text-[var(--color-lime)]" : "text-[var(--ink-3)]"}`} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 pb-[max(12px,env(safe-area-inset-bottom))] space-y-0.5">
          {(session?.user as { role?: string } | undefined)?.role === "SUPER_ADMIN" && (
            <Link href="/superadmin" className="flex items-center gap-3 h-11 lg:h-10 px-3 rounded-lg text-[15px] lg:text-[14px] font-medium text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--desk-raised)]">
              <ShieldCheck className="w-[18px] h-[18px] text-[var(--ink-3)]" /> Super admin
            </Link>
          )}
          <Link href="/admin/support" onClick={() => setIsOpen(false)} className="flex items-center gap-3 h-11 lg:h-10 px-3 rounded-lg text-[15px] lg:text-[14px] font-medium text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--desk-raised)]">
            <HelpCircle className="w-[18px] h-[18px] text-[var(--ink-3)]" /> Help
          </Link>

          {/* Who you're organizing for: logo, full college name, then log out as its own row */}
          <div className="mt-2 pt-3 border-t border-[var(--desk-line)] space-y-0.5">
            <Link
              href={can(level, "college") ? "/admin/college" : "/admin"}
              onClick={() => setIsOpen(false)}
              title={can(level, "college") ? "Edit college profile and public page" : profile.college}
              className="flex items-center gap-3 rounded-xl p-2 hover:bg-[var(--desk-raised)] transition-colors"
            >
              <span className="relative w-10 h-10 shrink-0 rounded-lg bg-white border border-[var(--desk-line)] overflow-hidden flex items-center justify-center text-[13px] font-bold text-[#0A1024]">
                {profile.logo ? <Image src={profile.logo} alt="" fill className="object-contain p-1" sizes="40px" /> : initials}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold leading-snug text-[var(--ink)] line-clamp-2">{profile.college || "Your college"}</span>
                <span className="block text-[12px] leading-snug text-[var(--ink-3)] line-clamp-2 mt-0.5">{profile.name}</span>
              </span>
            </Link>
            <button
              type="button"
              disabled={loggingOut}
              onClick={handleLogout}
              className="w-full flex items-center gap-3 h-11 lg:h-10 px-3 rounded-lg text-[15px] lg:text-[14px] font-medium text-[var(--ink-2)] hover:text-red-400 hover:bg-red-500/10 cursor-pointer transition-colors disabled:opacity-60"
            >
              <LogOut className="w-[18px] h-[18px]" aria-hidden="true" /> {loggingOut ? "Logging out..." : "Log out"}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

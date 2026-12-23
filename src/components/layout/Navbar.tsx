"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, X } from "lucide-react";
import { cn } from "@/utils/cn";
import { authClient } from "@/lib/auth-client";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { CHRISTMAS_THEME_ENABLED } from "@/lib/seasonal-theme";

const subscribeNoop = () => () => {};

// Real routes where a page exists; homepage sections otherwise
const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Events", href: "/events" },
  { label: "Colleges", href: "/colleges" },
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/#contact" },
];

interface NavbarProps {
  isAuthenticated?: boolean;
  onLogout?: () => void;
}

export function Navbar({ isAuthenticated: propIsAuthenticated, onLogout: propOnLogout }: NavbarProps) {
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const { data: session } = authClient.useSession();
  const role = mounted ? (session?.user as { role?: string } | undefined)?.role : undefined;
  const isOrganizer = role === "ORGANIZER" || role === "SUPER_ADMIN";
  const isAuthenticated = propIsAuthenticated !== undefined ? propIsAuthenticated : mounted && !!session;
  const dashboardHref = isOrganizer ? (role === "SUPER_ADMIN" ? "/superadmin" : "/admin") : "/dashboard";
  const profileHref = isOrganizer ? (role === "SUPER_ADMIN" ? "/superadmin" : "/admin/profile") : "/dashboard/profile";

  useEffect(() => {
    if (!isAuthenticated) return;
    router.prefetch(dashboardHref);
    if (profileHref !== dashboardHref) {
      router.prefetch(profileHref);
    }
  }, [isAuthenticated, dashboardHref, profileHref, router]);

  const handleLogout = async () => {
    if (propOnLogout) {
      propOnLogout();
    } else {
      await authClient.signOut();
      window.location.reload();
    }
  };

  const name = session?.user?.name || "User";
  const avatar = session?.user?.image;
  const initial = name[0]?.toUpperCase() || "U";

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const closeMenu = () => setMenuOpen(false);

  const pathname = usePathname();
  // Return to the current page (e.g. an event) after log in / sign up instead of the dashboard
  const back = pathname && pathname !== "/" ? `?callbackUrl=${encodeURIComponent(pathname)}` : "";
  // "/" only matches exactly; section anchors (/#about) are never "current"
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : !href.includes("#") && pathname.startsWith(href);

  // Lock page scroll and allow Esc while the drawer is open
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <>
      <header
        className={cn(
          "fixed top-0 left-0 right-0 z-[1000] transition-all duration-500 border-b",
          scrolled
            ? cn(
                "bg-[color-mix(in_srgb,var(--color-background)_88%,transparent)] backdrop-blur-[18px] backdrop-saturate-[160%] py-[14px]",
                CHRISTMAS_THEME_ENABLED
                  ? "border-[#D6B875]/25 shadow-[0_8px_30px_-16px_rgba(214,184,117,0.22)]"
                  : "border-[var(--color-border)]"
              )
            : "py-[22px] border-transparent"
        )}
      >
        {CHRISTMAS_THEME_ENABLED && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#D6B875]/55 to-transparent"
          />
        )}
        <div className="max-w-[1360px] mx-auto px-4 sm:px-10">
          <nav className="flex items-center justify-between gap-2">
            <Link href="/" className="flex items-center gap-2 sm:gap-[10px] font-archivo font-bold text-[17px] sm:text-[19px] shrink-0 group">
              <span className="relative inline-flex items-center justify-center">
                <Image src="/logo-mark.png" alt="CollegeEvent logo" width={34} height={34} className="logo-mark w-[30px] h-[30px] sm:w-[34px] sm:h-[34px]" priority />
                {CHRISTMAS_THEME_ENABLED && (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 text-[#D6B875] drop-shadow-[0_0_6px_rgba(214,184,117,0.7)] xmas-star-twinkle"
                    fill="currentColor"
                  >
                    <path d="M8 0.5L9.5 6.5L15.5 8L9.5 9.5L8 15.5L6.5 9.5L0.5 8L6.5 6.5L8 0.5Z" />
                  </svg>
                )}
              </span>
              <span>CollegeEvent</span>
            </Link>

            <div className="hidden lg:flex items-center gap-[38px]">
              {NAV_LINKS.map(({ label, href }) => (
                <Link
                  key={label}
                  href={href}
                  className={cn(
                    "text-[14.5px] font-medium relative py-1 transition-colors duration-300 hover:text-[var(--color-text-main)] group",
                    isActive(href) ? "text-[var(--color-text-main)]" : "text-[var(--color-text-muted)]"
                  )}
                >
                  {label}
                  <span className={cn(
                    "absolute left-0 -bottom-[2px] h-[1.5px] bg-[var(--color-lime)] transition-all duration-350 ease-[var(--ease-custom)] group-hover:w-full",
                    isActive(href) ? "w-full" : "w-0"
                  )}></span>
                </Link>
              ))}
            </div>

            <div className="flex items-center gap-2.5 sm:gap-[24px] shrink-0">
              <ThemeToggle />
              {isAuthenticated ? (
                <div className="hidden md:flex items-center gap-4">
                  <Link
                    href={dashboardHref}
                    prefetch
                    className="text-[13.5px] font-bold text-[var(--color-lime)] hover:text-[var(--color-text-main)] transition-colors duration-200 mr-1 cursor-pointer active:scale-95"
                  >
                    {role === "SUPER_ADMIN" ? "Super Admin" : isOrganizer ? "Admin Panel" : "Dashboard"}
                  </Link>
                  <Link
                    href={profileHref}
                    prefetch
                    aria-label="Open your profile"
                    className="flex items-center gap-3 px-3 py-1.5 rounded-full bg-[var(--color-card)] border border-[var(--color-border)] hover:border-[var(--color-lime)]/50 transition-colors cursor-pointer active:scale-95"
                  >
                    {avatar ? (
                      <img src={avatar} alt={name} className="w-7 h-7 rounded-full object-cover" />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[var(--color-lime)] to-[var(--color-coral)] flex items-center justify-center text-black font-bold text-[12px]">
                        {initial}
                      </div>
                    )}
                    <span className="text-[13px] font-medium mr-2">{name}</span>
                  </Link>
                  <button 
                    onClick={handleLogout}
                    className="text-[13.5px] font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors duration-300 cursor-pointer"
                  >
                    Log out
                  </button>
                </div>
              ) : (
                <div className="hidden md:flex items-center gap-[24px]">
                  <Link
                    href={`/login${back}`}
                    className="text-[16px] font-medium text-[var(--color-text-main)] hover:text-[var(--color-lime)] transition-colors duration-300 font-archivo"
                  >
                    Log in
                  </Link>
                  <Link 
                    href={`/signup${back}`}
                    className="btn btn-primary !py-[10px] !px-[20px] !text-[15px]"
                  >
                    Sign up
                  </Link>
                </div>
              )}

              {/* Burger Menu for Mobile */}
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                aria-expanded={menuOpen}
                className="lg:hidden relative w-10 h-10 rounded-xl bg-[var(--color-card)] border border-[var(--color-border)] flex items-center justify-center"
              >
                <span
                  className={cn(
                    "absolute block w-4 h-[1.5px] bg-[var(--color-text-main)] transition-all duration-300 top-[19.3px] left-[11px]",
                    menuOpen && "opacity-0"
                  )}
                ></span>
                <span
                  className={cn(
                    "absolute block w-4 h-[1.5px] bg-[var(--color-text-main)] transition-all duration-300 left-[11px]",
                    menuOpen ? "top-[19.3px] rotate-45" : "top-[14px]"
                  )}
                ></span>
                <span
                  className={cn(
                    "absolute block w-4 h-[1.5px] bg-[var(--color-text-main)] transition-all duration-300 left-[11px]",
                    menuOpen ? "top-[19.3px] -rotate-45" : "top-[24.6px]"
                  )}
                ></span>
              </button>
            </div>
          </nav>
        </div>
      </header>

      {/* Mobile Drawer Overlay */}
      <div
        className={cn(
          "fixed inset-0 bg-black/40 backdrop-blur-[3px] z-[1100] transition-opacity duration-400",
          menuOpen ? "opacity-100 visible" : "opacity-0 invisible"
        )}
        onClick={closeMenu}
      ></div>

      {/* Mobile Drawer */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className={cn(
          "fixed top-0 right-0 h-[100dvh] w-[86%] max-w-[360px] z-[1200] bg-[var(--color-background)] border-l border-[var(--color-border)] px-6 pt-5 pb-[max(24px,env(safe-area-inset-bottom))] flex flex-col transition-transform duration-500 ease-[var(--ease-custom)]",
          menuOpen ? "translate-x-0 shadow-[-20px_0_60px_-20px_rgba(0,0,0,.35)]" : "translate-x-full"
        )}
      >
        <div className="flex items-center justify-between mb-6">
          <span className="text-[12px] font-semibold tracking-[.14em] uppercase text-[var(--color-text-faint)]">Menu</span>
          <button
            onClick={closeMenu}
            aria-label="Close menu"
            className="w-10 h-10 rounded-xl bg-[var(--color-card)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-main)]"
          >
            <X className="w-[18px] h-[18px]" />
          </button>
        </div>

        <nav className="flex flex-col gap-1">
          {NAV_LINKS.map(({ label, href }) => (
            <Link
              key={label}
              href={href}
              onClick={closeMenu}
              aria-current={isActive(href) ? "page" : undefined}
              className={cn(
                "flex items-center justify-between px-4 py-3.5 rounded-2xl text-[17px] font-semibold font-archivo transition-colors",
                isActive(href)
                  ? "bg-[var(--color-lime)] text-[#0B0B08]"
                  : "text-[var(--color-text-main)] active:bg-[var(--color-bg-elevated)]"
              )}
            >
              {label}
              <ArrowUpRight className={cn("w-[18px] h-[18px]", isActive(href) ? "opacity-80" : "opacity-35")} />
            </Link>
          ))}
        </nav>

        {/* Account actions sit at the bottom, within thumb reach */}
        <div className="mt-auto pt-6 border-t border-[var(--color-border)] flex flex-col gap-3">
        {isAuthenticated ? (
          <>
            <Link href={dashboardHref} prefetch onClick={closeMenu} className="text-[17px] font-bold text-[var(--color-lime)] hover:text-[var(--color-text-main)]">
              {role === "SUPER_ADMIN" ? "Super Admin" : isOrganizer ? "Admin Panel" : "Dashboard"}
            </Link>
            <Link href={profileHref} prefetch onClick={closeMenu} aria-label="Open your profile" className="flex items-center gap-3 px-3 py-2 rounded-full bg-[var(--color-card)] border border-[var(--color-border)] w-fit">
              {avatar ? (
                <img src={avatar} alt={name} className="w-7 h-7 rounded-full object-cover" />
              ) : (
                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[var(--color-lime)] to-[var(--color-coral)] flex items-center justify-center text-black font-bold text-[12px]">
                  {initial}
                </div>
              )}
              <span className="text-[14px] font-medium text-[var(--color-text-main)]">{name}</span>
            </Link>
            <button 
              onClick={() => { closeMenu(); handleLogout(); }}
              className="w-full flex items-center justify-center gap-2 px-[28px] py-[15px] rounded-full font-semibold text-[15px] bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-main)] transition-all duration-350 cursor-pointer"
            >
              Log out
            </button>
          </>
        ) : (
          <>
            <Link
              href={`/signup${back}`}
              onClick={closeMenu}
              className="btn btn-primary w-full"
            >
              Sign up free
            </Link>
            <Link
              href={`/login${back}`}
              onClick={closeMenu}
              className="w-full flex items-center justify-center px-[28px] py-[14px] rounded-full font-semibold text-[15px] bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-main)]"
            >
              Log in
            </Link>
          </>
        )}
        </div>
      </div>
    </>
  );
}

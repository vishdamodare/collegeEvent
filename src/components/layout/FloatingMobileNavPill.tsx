"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/utils/cn";

export interface MobilePillTab {
  label: string;
  href: string;
  icon: LucideIcon;
  active: boolean;
  badge?: number;
}

interface FloatingMobileNavPillProps {
  items: MobilePillTab[];
  ariaLabel?: string;
  reserveSpace?: boolean;
  navClassName?: string;
  activeClassName?: string;
  inactiveClassName?: string;
}

/**
 * Shared compact floating pill mobile navigation with eager route prefetching,
 * steady sizing, and instant optimistic tap feedback.
 */
export function FloatingMobileNavPill({
  items,
  ariaLabel = "Mobile navigation",
  reserveSpace = false,
  navClassName,
  activeClassName,
  inactiveClassName,
}: FloatingMobileNavPillProps) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const pillId = useId();
  const [optimistic, setOptimistic] = useState<{ label: string; from: string } | null>(null);

  const hrefKey = items.map((i) => i.href).join("|");
  useEffect(() => {
    for (const item of items) {
      router.prefetch(item.href);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hrefKey, router]);

  const activePending = optimistic && optimistic.from === pathname ? optimistic.label : null;

  return (
    <>
      {reserveSpace && (
        <div
          aria-hidden
          className="md:hidden h-[calc(4.15rem+env(safe-area-inset-bottom))]"
        />
      )}
      <div className="md:hidden fixed bottom-[max(12px,env(safe-area-inset-bottom))] inset-x-0 z-40 flex justify-center px-3 pointer-events-none">
        <nav
          aria-label={ariaLabel}
          className={cn(
            "pointer-events-auto w-full p-1 rounded-full border backdrop-blur-xl shadow-[0_14px_38px_-10px_rgba(0,0,0,0.5)]",
            items.length >= 5 ? "max-w-[348px]" : "max-w-[276px]",
            navClassName ??
              "border-[var(--color-border-bright)] bg-[color-mix(in_srgb,var(--color-bg-elevated)_94%,transparent)]"
          )}
        >
          <div
            className="grid items-center h-[44px]"
            style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
          >
            {items.map((item) => {
              const Icon = item.icon;
              const isHighlighted = activePending ? activePending === item.label : item.active;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch
                  aria-label={item.label}
                  aria-current={item.active ? "page" : undefined}
                  onPointerDown={() => {
                    if (!item.active) {
                      setOptimistic({ label: item.label, from: pathname });
                    }
                  }}
                  onClick={(e) => {
                    if (item.active) {
                      e.preventDefault();
                      setOptimistic(null);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                      return;
                    }
                    setOptimistic({ label: item.label, from: pathname });
                  }}
                  className={cn(
                    "relative h-full flex flex-col items-center justify-center gap-[2px] rounded-full touch-manipulation select-none transition-colors duration-200 active:scale-95",
                    isHighlighted
                      ? "text-[var(--color-text-main)] font-bold"
                      : inactiveClassName ??
                          "text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] font-medium"
                  )}
                >
                  {isHighlighted && (
                    <motion.span
                      layoutId={`floating-nav-pill-${pillId}`}
                      transition={{
                        type: "spring",
                        stiffness: 460,
                        damping: 34,
                        mass: 0.75,
                      }}
                      className={cn(
                        "absolute inset-0 rounded-full z-0",
                        activeClassName ??
                          "bg-[color-mix(in_srgb,var(--color-text-main)_12%,transparent)] ring-1 ring-[var(--color-border)] shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]"
                      )}
                      aria-hidden
                    />
                  )}
                  <span className="relative z-10 inline-flex transition-transform duration-200">
                    <Icon
                      className={cn(
                        "w-[17px] h-[17px] transition-transform duration-200",
                        isHighlighted && "stroke-[2.35] scale-105"
                      )}
                      aria-hidden
                    />
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="absolute -top-1 -right-2 min-w-[14px] h-[14px] px-1 rounded-full bg-amber-400 text-black text-[8.5px] font-bold flex items-center justify-center leading-none">
                        {item.badge > 99 ? "99+" : item.badge}
                      </span>
                    )}
                  </span>
                  <span className="relative z-10 text-[9.5px] leading-none tracking-tight truncate max-w-[92%]">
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

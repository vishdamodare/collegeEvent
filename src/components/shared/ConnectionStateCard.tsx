import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";

interface ConnectionStateCardProps {
  badge: string;
  stamp?: string;
  code?: string;
  title: string;
  description: string;
  actions?: ReactNode;
  fullScreen?: boolean;
}

/**
 * Editorial CollegeEvent ticket-stub status layout for 404 and error recovery screens.
 */
export function ConnectionStateCard({
  badge,
  stamp = "VOID",
  code,
  title,
  description,
  actions,
  fullScreen = true,
}: ConnectionStateCardProps) {
  return (
    <main
      className={`${
        fullScreen ? "min-h-screen py-16" : "min-h-[70vh] py-12"
      } flex flex-col items-center justify-center bg-background px-4 text-text-main`}
    >
      <div className="ce-ticket-enter w-full max-w-[430px]">
        {/* Top half of the ticket stub */}
        <div className="rounded-t-[24px] rounded-b-[10px] bg-[var(--color-ticket)] text-[var(--color-ticket-ink)] border border-[var(--color-border-bright)] overflow-hidden shadow-[0_24px_56px_-22px_rgba(0,0,0,0.48)]">
          <div className="px-5 pt-3.5 pb-2.5 flex items-center justify-between gap-2 border-b border-[#0A1024]/10">
            <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <Image src="/logo-mark.png" alt="" width={20} height={20} className="w-5 h-5" />
              <span className="font-anton text-[14px] tracking-tight">CollegeEvent</span>
            </Link>
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--color-ticket-muted)]">
              {badge}
            </span>
          </div>

          <div className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              {code && (
                <div className="shrink-0 rounded-xl bg-[var(--color-marigold)] text-[#0A1024] px-3.5 py-2 text-center leading-none">
                  <div className="text-[9.5px] font-bold uppercase tracking-wider">CODE</div>
                  <div className="mt-0.5 font-anton text-[26px] tracking-tight tabular-nums">
                    {code}
                  </div>
                </div>
              )}

              <span className="-rotate-3 inline-block rounded-md border-2 border-[#DC2229] px-2.5 py-1 font-mono text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#DC2229]">
                {stamp}
              </span>
            </div>

            <h1 className="mt-5 font-anton text-[24px] sm:text-[28px] font-bold leading-[1.12] tracking-tight text-[#0A1024]">
              {title}
            </h1>

            <p className="mt-2.5 text-[14px] leading-relaxed text-[var(--color-ticket-muted)]">
              {description}
            </p>
          </div>
        </div>

        {/* Perforated tear gap */}
        <div className="relative h-3 flex items-center px-5" aria-hidden>
          <div className="w-full border-t-2 border-dashed border-[var(--color-border-bright)]" />
        </div>

        {/* Slightly detached bottom stub with action buttons */}
        <div className="ce-stub-drift rounded-t-[10px] rounded-b-[24px] bg-[var(--color-ticket)] text-[var(--color-ticket-ink)] border border-[var(--color-border-bright)] px-5 py-4 shadow-[0_20px_48px_-20px_rgba(0,0,0,0.45)]">
          {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
          <div className="mt-3 pt-2.5 border-t border-[#0A1024]/10 flex items-center justify-between text-[11px] font-mono text-[var(--color-ticket-muted)]">
            <span>ADMIT ONE · CAMPUS PASS</span>
            <span>COLLEGEVENT.IN</span>
          </div>
        </div>
      </div>
    </main>
  );
}

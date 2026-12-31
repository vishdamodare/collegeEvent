"use client";

import Link from "next/link";
import { ArrowRight, Bookmark, Snowflake, Ticket, User } from "lucide-react";
import { GiftBox } from "@/components/shared/ChristmasIcons";
import { NewYearFirework } from "@/components/shared/NewYearIcons";
import { useNewYearState } from "@/lib/use-new-year-state";

interface JoinCtaProps {
  isAuthenticated?: boolean;
  firstName?: string;
  ticketCount?: number;
}

export function JoinCta({ isAuthenticated = false, firstName, ticketCount = 0 }: JoinCtaProps) {
  const { unlocked: isNewYear } = useNewYearState();

  if (isAuthenticated) {
    return (
      <section className="py-10 sm:py-14">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-10">
          <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-6">
            <div>
              <h2 className="text-[clamp(22px,2.8vw,30px)]">
                {firstName ? `${firstName}’s Campus Hub` : "Your Campus Hub"}
              </h2>
              <p className="mt-1.5 text-[15.5px] text-[var(--color-text-muted)]">
                {ticketCount > 0
                  ? `You have ${ticketCount} active ${ticketCount === 1 ? "ticket" : "tickets"} ready for check-in.`
                  : "Jump straight to your saved events, tickets, or campus preferences."}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 shrink-0">
              <Link
                href="/dashboard/tickets"
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--color-border-bright)] bg-[var(--color-bg-elevated)] px-4 py-3 text-[14px] font-semibold hover:border-[var(--color-lime)] transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-[var(--color-lime)]" aria-hidden />
                  My Tickets
                </span>
                <ArrowRight className="w-4 h-4 text-[var(--color-text-faint)]" aria-hidden />
              </Link>
              <Link
                href="/dashboard/saved"
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--color-border-bright)] bg-[var(--color-bg-elevated)] px-4 py-3 text-[14px] font-semibold hover:border-[var(--color-lime)] transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-[var(--color-lime)]" aria-hidden />
                  Saved
                </span>
                <ArrowRight className="w-4 h-4 text-[var(--color-text-faint)]" aria-hidden />
              </Link>
              <Link
                href="/dashboard/profile"
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--color-border-bright)] bg-[var(--color-bg-elevated)] px-4 py-3 text-[14px] font-semibold hover:border-[var(--color-lime)] transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <User className="w-4 h-4 text-[var(--color-lime)]" aria-hidden />
                  Profile
                </span>
                <ArrowRight className="w-4 h-4 text-[var(--color-text-faint)]" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-10 sm:py-14">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-10">
        <div
          className={
            isNewYear
              ? "relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#070913] via-[#11162B] to-[#1A1B38] text-white border border-[#E5C158]/35 px-5 py-7 sm:px-10 sm:py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-6 shadow-[0_24px_60px_-20px_rgba(229,193,88,0.22)]"
              : "relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#E62935] via-[#C81E2A] to-[#8E1622] text-white border border-[#D6B875]/35 px-5 py-7 sm:px-10 sm:py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-6 shadow-[0_24px_54px_-20px_rgba(230,41,53,0.45)]"
          }
        >
          {isNewYear ? (
            <>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-6 right-8 sm:right-24 font-anton text-[108px] sm:text-[156px] leading-none tracking-tight text-[#E5C158]/[0.06] select-none"
              >
                2027
              </span>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(45%_70%_at_90%_20%,rgba(229,193,88,0.14),transparent_70%),radial-gradient(40%_60%_at_15%_90%,rgba(139,92,246,0.12),transparent_70%)]"
              />
            </>
          ) : (
            <Snowflake
              aria-hidden="true"
              className="pointer-events-none absolute -right-6 -bottom-8 w-44 h-44 text-white/10 rotate-12"
            />
          )}
          <div className="relative z-[1]">
            <h2 className="text-[clamp(22px,3vw,34px)]">Keep your tickets and saved events together</h2>
            <p className="mt-2 text-[15px] sm:text-[16px] text-white/80 max-w-[52ch]">
              Sign in with Google to shortlist events and store your QR entry passes in one place.
            </p>
          </div>
          <div className="relative z-[1] flex items-center gap-4 w-full sm:w-auto shrink-0">
            {isNewYear ? (
              <NewYearFirework className="hidden sm:block w-11 h-11 shrink-0 drop-shadow-[0_6px_16px_rgba(229,193,88,0.3)] ny-star-twinkle" />
            ) : (
              <GiftBox className="hidden sm:block w-12 h-12 shrink-0 drop-shadow-[0_8px_18px_rgba(0,0,0,0.3)] xmas-sway" />
            )}
            <Link
              href="/signup"
              className={
                isNewYear
                  ? "btn bg-[#E5C158] text-[#070913] font-bold border border-[#F3DF9B]/50 shadow-[0_10px_28px_-8px_rgba(229,193,88,0.45)] hover:bg-[#ECCD72] w-full sm:w-auto"
                  : "btn bg-[#080A14] text-white border border-[#D6B875]/40 hover:bg-black w-full sm:w-auto"
              }
            >
              Create free account <ArrowRight className="w-4 h-4" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

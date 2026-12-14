import Link from "next/link";
import { ArrowRight, Bookmark, Ticket, User } from "lucide-react";

interface JoinCtaProps {
  isAuthenticated?: boolean;
  firstName?: string;
  ticketCount?: number;
}

export function JoinCta({ isAuthenticated = false, firstName, ticketCount = 0 }: JoinCtaProps) {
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
        <div className="rounded-3xl bg-[var(--color-lime)] text-[#0B0B08] px-5 py-7 sm:px-10 sm:py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-6 shadow-[0_24px_60px_-24px_rgba(var(--lime-rgb),0.55)]">
          <div>
            <h2 className="text-[clamp(22px,3vw,34px)]">One account. Every campus fest.</h2>
            <p className="mt-2 text-[15px] sm:text-[16px] opacity-90 max-w-[52ch]">
              Sign up once with Google, register in one tap, and keep all your QR passes in one place.
            </p>
          </div>
          <div className="w-full sm:w-auto shrink-0">
            <Link href="/signup" className="btn bg-[#0B0B08] text-white hover:bg-black w-full sm:w-auto">
              Create free account <ArrowRight className="w-4 h-4" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

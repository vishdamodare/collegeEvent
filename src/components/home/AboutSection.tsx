import Link from "next/link";
import { ArrowUpRight, QrCode, Search, Ticket } from "lucide-react";

const STEPS = [
  {
    icon: Search,
    title: "Find your fest",
    body: "Search or filter fests across campuses by category, entry fee, or date — all in one feed.",
  },
  {
    icon: Ticket,
    title: "Register in a minute",
    body: "Sign in with Google once, confirm your details, and lock in your solo or team spot.",
  },
  {
    icon: QrCode,
    title: "Walk in with your QR",
    body: "Your pass stays saved in My Tickets. Show the QR at the gate for instant check-in.",
  },
];

export function AboutSection() {
  return (
    <section id="about" className="py-12 sm:py-16 bg-[var(--color-bg-elevated)] border-t border-[var(--color-border)]">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
          <div>
            <h2 className="text-[clamp(26px,3.6vw,40px)]">How it works</h2>
            <p className="mt-2 text-[15.5px] sm:text-[17px] leading-[1.55] text-[var(--color-text-muted)] max-w-[46ch]">
              Built like a student pocket pass — from finding an event to walking through the campus gate.
            </p>
          </div>

          <Link
            href="/organizer"
            className="group inline-flex items-center justify-between gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] px-4 sm:px-5 py-3.5 transition-colors hover:border-[var(--color-lime)] shrink-0"
          >
            <span className="text-[14px] leading-snug">
              <span className="font-semibold text-[var(--color-text-main)]">Organising a fest?</span>{" "}
              <span className="font-semibold text-[var(--color-lime)]">Open Organizer Portal</span>
            </span>
            <ArrowUpRight
              className="w-4.5 h-4.5 shrink-0 text-[var(--color-lime)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <li
                key={step.title}
                className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 sm:p-6 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center justify-center w-10 h-10 rounded-xl border border-[color-mix(in_srgb,var(--color-lime)_40%,transparent)] bg-[color-mix(in_srgb,var(--color-lime)_12%,var(--color-bg-elevated))] text-[var(--color-lime)]">
                    <Icon className="w-5 h-5" aria-hidden />
                  </span>
                  <span className="text-[12px] font-bold uppercase tracking-wider text-[var(--color-text-faint)]">
                    0{i + 1}
                  </span>
                </div>
                <h3 className="text-[18px] sm:text-[19px] leading-snug mt-1">{step.title}</h3>
                <p className="text-[14.5px] sm:text-[15px] leading-[1.55] text-[var(--color-text-muted)]">
                  {step.body}
                </p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

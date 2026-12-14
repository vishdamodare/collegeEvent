import Link from "next/link";
import { ArrowUpRight, QrCode, Search } from "lucide-react";

const HIGHLIGHTS = [
  {
    icon: Search,
    title: "All campus events in one schedule",
    body: "Compare dates, entry fees, and team formats across colleges without jumping between WhatsApp forwards and forms.",
  },
  {
    icon: QrCode,
    title: "Direct pass or official portal",
    body: "Get an instant QR pass in My Tickets for direct registrations, or open the host college registration link directly.",
  },
];

export function AboutSection() {
  return (
    <section id="about" className="py-12 sm:py-16 bg-[var(--color-bg-elevated)] border-t border-[var(--color-border)]">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
          <div>
            <h2 className="text-[clamp(26px,3.6vw,40px)]">About CollegeEvent</h2>
            <p className="mt-2 text-[15.5px] sm:text-[17px] leading-[1.55] text-[var(--color-text-muted)] max-w-[48ch]">
              Built for college fests, hackathons, and student committees across Mumbai, Pune, and Bengaluru.
            </p>
          </div>

          <Link
            href="/organizer"
            className="group inline-flex items-center justify-between gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] px-4 sm:px-5 py-3.5 transition-colors hover:border-[var(--color-lime)] shrink-0"
          >
            <span className="text-[14px] leading-snug">
              <span className="font-semibold text-[var(--color-text-main)]">Hosting an event?</span>{" "}
              <span className="font-semibold text-[var(--color-lime)]">Organizer Portal</span>
            </span>
            <ArrowUpRight
              className="w-4.5 h-4.5 shrink-0 text-[var(--color-lime)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 sm:p-6 flex items-start gap-4"
              >
                <span className="flex items-center justify-center w-10 h-10 rounded-xl border border-[var(--color-border-bright)] bg-[var(--color-bg-elevated)] text-[var(--color-lime)] shrink-0">
                  <Icon className="w-5 h-5" aria-hidden />
                </span>
                <div>
                  <h3 className="text-[17.5px] sm:text-[18.5px] leading-snug">{item.title}</h3>
                  <p className="mt-1.5 text-[14.5px] sm:text-[15px] leading-[1.55] text-[var(--color-text-muted)]">
                    {item.body}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

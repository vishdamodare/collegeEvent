"use client";

import Link from "next/link";
import { ArrowUpRight, Flame } from "lucide-react";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { SectionFestiveMark } from "@/components/shared/FestiveOrnaments";
import { useNewYearState } from "@/lib/use-new-year-state";

interface Category {
  name: string;
  count: string;
  icon: string;
  glow: string;
  slug: string;
  nearestCity?: string;
  trending?: boolean;
}

interface CategoryGridProps {
  categories: Category[];
}

export function CategoryGrid({ categories }: CategoryGridProps) {
  const { unlocked: isNewYear } = useNewYearState();
  // Only categories a student can actually find something in
  const live = categories.filter((c) => !c.count.startsWith("0 "));
  if (live.length === 0) return null;

  return (
    <section className="pb-12 sm:pb-16">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-10">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="text-[clamp(24px,3.4vw,38px)]">
              Browse by category
              <SectionFestiveMark />
            </h2>
            <p className="mt-1.5 text-[15px] sm:text-[15.5px] text-[var(--color-text-muted)]">
              Filter upcoming fests and competitions by track.
            </p>
          </div>
          <Link href="/events" className="shrink-0 text-[13.5px] sm:text-[14.5px] font-semibold text-[var(--color-lime)] hover:underline underline-offset-4">
            View all →
          </Link>
        </div>

        <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5 overflow-x-auto sm:overflow-visible snap-x snap-mandatory sm:snap-none scrollbar-hide overscroll-x-contain pb-2 sm:pb-0">
          {live.map((cat) => (
            <Link
              key={cat.slug}
              href={`/events?category=${cat.slug}`}
              className={`${isNewYear ? "ny-card-accent" : "xmas-card-accent"} group shrink-0 snap-start w-[216px] sm:w-auto rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-3.5 sm:p-4 hover:-translate-y-0.5 hover:border-[var(--color-lime)]/50 hover:bg-[var(--color-card-hover)] hover:shadow-[0_12px_28px_-14px_rgba(var(--lime-rgb),0.25)] transition-all flex items-center gap-3.5`}
            >
              <span
                className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[var(--color-lime)]"
                aria-hidden
              >
                <CategoryIcon slug={cat.slug} className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-[15.5px] truncate group-hover:text-[var(--color-lime)] transition-colors">
                    {cat.name}
                  </span>
                  {cat.trending && (
                    <Flame className="w-3.5 h-3.5 shrink-0 text-[var(--color-marigold)]" aria-label="Trending" />
                  )}
                </div>
                <div className="text-[12.5px] text-[var(--color-text-faint)] truncate">
                  {cat.count}
                  {cat.nearestCity ? ` · ${cat.nearestCity}` : ""}
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 shrink-0 text-[var(--color-text-faint)] group-hover:text-[var(--color-lime)] transition-colors" aria-hidden />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

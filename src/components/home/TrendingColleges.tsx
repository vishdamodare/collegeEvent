"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ChevronRight, GraduationCap } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { SectionFestiveSprig } from "@/components/shared/FestiveOrnaments";
import { useNewYearState } from "@/lib/use-new-year-state";

export interface College {
  name: string;
  short?: string;
  loc: string;
  events: string;
  registrations: string;
  img?: string;
  credit?: { text: string; url: string };
  rating?: string;
  logo?: string;
  accent?: string;
  tag?: string;
  slug: string;
  verified?: boolean;
  categories?: string;
}

interface TrendingCollegesProps {
  colleges: College[];
}

export function CollegeCard({
  college,
  priority = false,
  eager = false,
}: {
  college: College;
  priority?: boolean;
  eager?: boolean;
}) {
  const { unlocked: isNewYear } = useNewYearState();
  const accent = college.accent ?? "#2B5BD7";
  const eventCount = Number(college.events);
  const regCount = Number(college.registrations);
  const live = eventCount > 0;
  const hasStats = live || regCount > 0;

  return (
    <Link
      href={`/colleges/${college.slug}`}
      style={{ "--cc": accent } as React.CSSProperties}
      className={`${isNewYear ? "ny-card-accent" : "xmas-card-accent"} h-full rounded-2xl overflow-hidden bg-[var(--color-bg-elevated)] [[data-theme=light]_&]:bg-white border border-[var(--color-border)] relative cursor-pointer group flex flex-col transition-all duration-300 hover:-translate-y-1 hover:border-[var(--cc)] hover:shadow-[0_18px_40px_-14px_var(--cc)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cc)]`}
    >
      {/* brand-coloured top edge */}
      <span aria-hidden className="absolute inset-x-0 top-0 h-1 z-[3] bg-[var(--cc)]" />

      <div className="h-[164px] relative overflow-hidden shrink-0">
        {college.img ? (
          <Image
            src={college.img}
            alt={college.name}
            fill
            priority={priority}
            loading={!priority && eager ? "eager" : undefined}
            className="object-cover transition-transform duration-700 ease-[var(--ease-custom)] group-hover:scale-105"
            sizes="(max-width: 768px) 90vw, 360px"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[var(--cc)]/35 via-[var(--color-card-hover)] to-[var(--color-card)] flex items-center justify-center">
            <GraduationCap className="w-12 h-12 text-[var(--color-text-faint)] opacity-60" aria-hidden />
          </div>
        )}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

        <div className="absolute top-3 left-3 right-3 z-[2] flex flex-wrap gap-1.5">
          {live && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B0F1E]/85 border border-white/10 px-2.5 py-1 text-[11px] font-bold text-white">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden />
              {college.events} live
            </span>
          )}
          {college.tag && (
            <span className="inline-flex items-center rounded-full bg-[var(--color-marigold)] px-2.5 py-1 text-[11px] font-bold text-[#0B0B08]">
              {college.tag}
            </span>
          )}
        </div>

        {college.logo && (
          <span className="absolute bottom-2.5 left-3.5 z-[2] w-11 h-11 rounded-xl bg-white p-1 shadow-[0_6px_18px_rgba(0,0,0,.35)] ring-2 ring-white/80 transition-transform group-hover:scale-105">
            <span className="relative block w-full h-full">
              <Image src={college.logo} alt="" fill className="object-contain" sizes="44px" />
            </span>
          </span>
        )}
        {college.credit && (
          <span className="absolute bottom-2 right-3 z-[2] text-[9px] text-white/80 [text-shadow:0_1px_2px_rgba(0,0,0,.8)] pointer-events-none">
            {college.credit.text}
          </span>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2.5">
          <h3 className="text-[17.5px] font-archivo font-bold leading-snug line-clamp-2 group-hover:text-[var(--cc)] transition-colors">
            {college.name}
            {college.verified && (
              <CheckCircle2 className="inline-block w-[15px] h-[15px] ml-1.5 -mt-0.5 text-emerald-500" aria-label="Verified campus" />
            )}
          </h3>
        </div>

        <div className="mt-1 text-[13px] text-[var(--color-text-faint)] truncate">{college.loc}</div>

        {college.categories && (
          <div className="mt-2 text-[13px] text-[var(--color-text-muted)] line-clamp-1">{college.categories}</div>
        )}

        <div className="mt-auto pt-3 mt-3 border-t border-[var(--color-border)] flex items-center justify-between gap-3">
          {hasStats ? (
            <div className="flex items-center gap-3 text-[12.5px] text-[var(--color-text-muted)]">
              <span>
                <strong className="text-[var(--color-text-main)]">{college.events}</strong>{" "}
                {eventCount === 1 ? "event" : "events"}
              </span>
              <span aria-hidden className="text-[var(--color-border-bright)]">·</span>
              <span>
                <strong className="text-[var(--color-text-main)]">{college.registrations}</strong> registered
              </span>
            </div>
          ) : (
            <span className="text-[12.5px] text-[var(--color-text-faint)]">Campus hub</span>
          )}
          <span className="ml-auto text-[13px] font-bold text-[var(--cc)] opacity-85 group-hover:opacity-100 transition-all group-hover:translate-x-1">
            Explore →
          </span>
        </div>
      </div>
    </Link>
  );
}

export function TrendingColleges({ colleges }: TrendingCollegesProps) {
  const { unlocked: isNewYear } = useNewYearState();
  const [onlyLive, setOnlyLive] = useState(false);
  const reduce = useReducedMotion();

  const filtered = onlyLive ? colleges.filter((c) => Number(c.events) > 0) : colleges;
  const visible = filtered.slice(0, 6);

  return (
    <section
      id="colleges"
      className="relative overflow-hidden py-10 sm:py-16 bg-[color-mix(in_srgb,var(--color-bg-elevated)_82%,transparent)] border-y border-[var(--color-border)]"
    >
      <div
        aria-hidden="true"
        className={
          isNewYear
            ? "pointer-events-none absolute inset-0 bg-[radial-gradient(60%_70%_at_90%_10%,rgba(245,196,81,0.10),transparent_70%),radial-gradient(50%_60%_at_10%_90%,rgba(251,113,133,0.07),transparent_70%)]"
            : "pointer-events-none absolute inset-0 bg-[radial-gradient(60%_70%_at_90%_10%,rgba(22,75,55,0.14),transparent_70%),radial-gradient(50%_60%_at_10%_90%,rgba(214,184,117,0.08),transparent_70%)]"
        }
      />
      <div className="relative z-[1] max-w-[1360px] mx-auto px-4 sm:px-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3.5 mb-5 sm:mb-7">
          <div>
            <h2 className="text-[clamp(22px,3.6vw,38px)] leading-tight">
              Explore campuses
              <SectionFestiveSprig className="ml-2 align-middle" />
            </h2>
            <p className="mt-1 text-[14.5px] sm:text-[16.5px] text-[var(--color-text-muted)]">
              Tap any campus to see their fests, venues, and upcoming schedule.
            </p>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
            <div className="inline-flex rounded-full border border-[var(--color-border)] bg-[var(--color-background)] p-0.5">
              <button
                type="button"
                onClick={() => setOnlyLive(false)}
                aria-pressed={!onlyLive}
                className={`px-3 py-1 rounded-full text-[12.5px] sm:text-[13px] font-semibold transition-colors cursor-pointer touch-manipulation ${
                  !onlyLive ? "bg-[var(--color-lime)] text-[#0B0B08]" : "text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                }`}
              >
                Featured
              </button>
              <button
                type="button"
                onClick={() => setOnlyLive(true)}
                aria-pressed={onlyLive}
                className={`px-3 py-1 rounded-full text-[12.5px] sm:text-[13px] font-semibold transition-colors cursor-pointer touch-manipulation ${
                  onlyLive ? "bg-[var(--color-lime)] text-[#0B0B08]" : "text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                }`}
              >
                Live now
              </button>
            </div>

            <Link
              href="/colleges"
              className="inline-flex items-center gap-1 text-[13.5px] sm:text-[14.5px] font-semibold text-[var(--color-lime)] hover:underline underline-offset-4 shrink-0"
            >
              All {colleges.length} <ArrowRight className="w-3.5 h-3.5" aria-hidden />
            </Link>
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--color-border-bright)] bg-[var(--color-card)] p-8 text-center">
            <p className="text-[15px] text-[var(--color-text-muted)]">No campuses have live events right now.</p>
            <button
              type="button"
              onClick={() => setOnlyLive(false)}
              className="mt-3 text-[14px] font-semibold text-[var(--color-lime)] hover:underline cursor-pointer"
            >
              Show featured campuses
            </button>
          </div>
        ) : (
          <>
            {/* MOBILE GOOGLE-INSPIRED COMPACT CAMPUS LIST (< md): zero dead whitespace */}
            <div className="md:hidden space-y-2.5">
              {visible.map((college) => {
                const accent = college.accent ?? "#2B5BD7";
                const live = Number(college.events) > 0;
                return (
                  <motion.div
                    key={college.slug}
                    whileHover={reduce ? undefined : { y: -3, scale: 1.012 }}
                    whileTap={reduce ? undefined : { scale: 0.985 }}
                    transition={{ type: "spring", stiffness: 380, damping: 24 }}
                  >
                    <Link
                      href={`/colleges/${college.slug}`}
                      style={{ "--cc": accent } as React.CSSProperties}
                      className="group flex items-center gap-3.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-3 hover:border-[var(--cc)] hover:!shadow-[0_14px_30px_-14px_var(--cc)] transition-colors"
                    >
                      <div className="relative w-[72px] h-[72px] rounded-xl overflow-hidden bg-[var(--color-bg-elevated)] shrink-0 border border-[var(--color-border)]">
                        {college.img ? (
                          <Image
                            src={college.img}
                            alt={college.name}
                            fill
                            sizes="72px"
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <GraduationCap className="w-6 h-6 text-[var(--color-text-faint)]" aria-hidden />
                          </div>
                        )}
                        {college.logo && (
                          <span className="absolute bottom-1 left-1 w-6 h-6 rounded-md bg-white p-0.5 shadow">
                            <span className="relative block w-full h-full">
                              <Image src={college.logo} alt="" fill sizes="24px" className="object-contain" />
                            </span>
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-[15.5px] font-bold leading-snug truncate group-hover:text-[var(--cc)] transition-colors">
                            {college.name}
                          </h3>
                          {college.verified && (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-500" aria-label="Verified campus" />
                          )}
                        </div>

                        <p className="mt-0.5 text-[12.5px] text-[var(--color-text-faint)] truncate">{college.loc}</p>

                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px]">
                          {live ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-500">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden />
                              {college.events} live
                            </span>
                          ) : college.tag ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-[var(--color-text-muted)] truncate">
                              <span className="truncate">{college.tag}</span>
                            </span>
                          ) : (
                            <span className="text-[var(--color-text-faint)]">Campus hub</span>
                          )}
                        </div>
                      </div>

                      <ChevronRight className="w-4 h-4 shrink-0 text-[var(--color-text-faint)] group-hover:text-[var(--cc)] group-hover:translate-x-0.5 transition-all" aria-hidden />
                    </Link>
                  </motion.div>
                );
              })}
            </div>

            {/* TABLET & DESKTOP GRID (md+) */}
            <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {visible.map((college) => (
                <CollegeCard key={college.slug} college={college} />
              ))}
            </div>
          </>
        )}

        <div className="mt-6 sm:mt-8 flex justify-center">
          <Link
            href="/colleges"
            className="btn btn-glass !rounded-full !px-7 !py-3 !text-[14px] w-full sm:w-auto"
          >
            View all {colleges.length} campuses <ArrowRight className="w-4 h-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}

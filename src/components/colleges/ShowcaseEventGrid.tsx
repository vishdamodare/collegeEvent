"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Award, MapPin, Users, X } from "lucide-react";

export interface ShowcaseEventItem {
  id: string;
  title: string;
  category: string;
  shortDescription: string;
  fullDescription: string;
  location: string;
  imageUrl?: string;
  tags?: string[];
  teamLabel?: string;
  eligibility?: string;
  rules?: string;
  judgingCriteria?: string;
  prizes?: { title: string; cashPrize?: number; goodies?: string }[];
  faqs?: { question: string; answer: string }[];
}

/** Non-timeline card grid showing the types of events a college hosts, with scroll-in pop-up, hover lift, and mobile-friendly detail modal. */
export function ShowcaseEventGrid({ events }: { events: ShowcaseEventItem[] }) {
  const reduce = useReducedMotion();
  const [selected, setSelected] = useState<ShowcaseEventItem | null>(null);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [selected]);

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {events.map((evt, i) => (
          <motion.article
            key={evt.id}
            initial={reduce ? false : { opacity: 0, y: 28, scale: 0.96 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45, delay: Math.min(i % 3, 2) * 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="min-w-0"
          >
            <button
              type="button"
              onClick={() => setSelected(evt)}
              className="group w-full h-full text-left rounded-2xl overflow-hidden border border-[color:var(--c-line)] bg-[color:var(--c-card)] flex flex-col cursor-pointer touch-manipulation transition-[transform,border-color,box-shadow] duration-300 ease-out active:scale-[0.99] hover:-translate-y-1.5 hover:border-[var(--a)] hover:shadow-[0_18px_38px_-14px_rgba(0,0,0,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dt)]"
            >
              {evt.imageUrl && (
                <div className="relative w-full h-40 sm:h-44 overflow-hidden bg-[color:var(--c-thumb)]">
                  <Image
                    src={evt.imageUrl}
                    alt={evt.title}
                    fill
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                </div>
              )}
              <div className="p-4 sm:p-5 flex-1 flex flex-col w-full min-w-0">
                <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-[var(--dt)]">{evt.category}</span>
                <h3 className="mt-1 font-bold text-base sm:text-lg leading-snug break-words transition-colors group-hover:text-[var(--dt)]">{evt.title}</h3>
                <p className="mt-2 text-sm text-[color:var(--c-muted)] line-clamp-3 break-words">{evt.shortDescription}</p>
                <div className="mt-auto pt-4 flex items-center justify-between gap-2 text-xs text-[color:var(--c-faint)]">
                  <span className="truncate min-w-0">{evt.location}</span>
                  <span className="shrink-0 inline-flex items-center gap-1 font-semibold text-[var(--dt)] sm:opacity-80 group-hover:opacity-100">
                    View <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </button>
          </motion.article>
        ))}
      </div>

      <AnimatePresence>
        {selected && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="showcase-modal-title"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduce ? undefined : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6"
          >
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? undefined : { opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full sm:max-w-2xl max-h-[92dvh] sm:max-h-[88dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-2xl border border-[color:var(--c-line)] bg-[color:var(--c-card)] text-[color:var(--c-fg)] shadow-2xl pb-[env(safe-area-inset-bottom)]"
            >
              {/* Sticky mobile grab bar + accessible 44px close target without displacing the hero image */}
              <div className="sticky top-0 z-20 flex items-center justify-between px-4 pt-3 pb-2 sm:justify-end sm:px-3 sm:pt-3 sm:pb-0 sm:-mb-12 pointer-events-none">
                <span aria-hidden="true" className="w-10 h-1 rounded-full bg-[color:var(--c-line2)] mx-auto sm:hidden translate-x-5" />
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close event details"
                  className="pointer-events-auto w-10 h-10 rounded-full bg-black/65 text-white hover:bg-black/85 active:scale-95 flex items-center justify-center cursor-pointer touch-manipulation backdrop-blur-sm focus-visible:outline-2 focus-visible:outline-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {selected.imageUrl && (
                <div className="relative w-full h-48 sm:h-72 bg-[color:var(--c-thumb)]">
                  <Image
                    src={selected.imageUrl}
                    alt={selected.title}
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 100vw, 672px"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <span className="absolute left-4 bottom-3 sm:left-5 sm:bottom-4 rounded-full bg-black/60 border border-white/20 backdrop-blur-md px-3 py-1 text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-white">
                    {selected.category}
                  </span>
                </div>
              )}

              <div className="p-5 sm:p-8 space-y-5 sm:space-y-6">
                <div>
                  {!selected.imageUrl && (
                    <span className="text-xs font-semibold uppercase tracking-wide text-[var(--dt)]">{selected.category}</span>
                  )}
                  <h3 id="showcase-modal-title" className="font-anton text-2xl sm:text-3xl leading-tight mt-1 break-words">
                    {selected.title}
                  </h3>
                  <div className="mt-3 flex flex-col sm:flex-row sm:flex-wrap gap-2 sm:gap-3 text-xs sm:text-sm text-[color:var(--c-muted)]">
                    <span className="inline-flex items-start sm:items-center gap-1.5 min-w-0">
                      <MapPin className="w-4 h-4 text-[var(--dt)] shrink-0 mt-0.5 sm:mt-0" />
                      <span className="break-words">{selected.location}</span>
                    </span>
                    {selected.teamLabel && (
                      <span className="inline-flex items-center gap-1.5 shrink-0">
                        <Users className="w-4 h-4 text-[var(--dt)] shrink-0" />
                        {selected.teamLabel}
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-sm sm:text-[15px] leading-relaxed text-[color:var(--c-muted)] whitespace-pre-line break-words">
                  {selected.fullDescription}
                </p>

                {selected.prizes && selected.prizes.length > 0 && (
                  <div className="rounded-xl border border-[color:var(--c-line)] bg-[color:var(--c-soft)] p-3.5 sm:p-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--dt)] flex items-center gap-1.5 mb-2.5">
                      <Award className="w-4 h-4" /> Prizes & Recognition
                    </h4>
                    <ul className="space-y-2 sm:space-y-1.5 text-sm">
                      {selected.prizes.map((p, idx) => (
                        <li key={idx} className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-3">
                          <span className="font-semibold">{p.title}</span>
                          <span className="text-[color:var(--c-muted)] sm:text-right">
                            {[
                              p.cashPrize ? `₹${p.cashPrize.toLocaleString("en-IN")}` : "",
                              p.goodies || "",
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {selected.eligibility && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[color:var(--c-faint)] mb-1">Eligibility</h4>
                    <p className="text-sm text-[color:var(--c-muted)] break-words">{selected.eligibility}</p>
                  </div>
                )}

                {selected.rules && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[color:var(--c-faint)] mb-1">Format & Rules</h4>
                    <p className="text-sm text-[color:var(--c-muted)] whitespace-pre-line break-words">{selected.rules}</p>
                  </div>
                )}

                {selected.judgingCriteria && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[color:var(--c-faint)] mb-1">Judging Criteria</h4>
                    <p className="text-sm text-[color:var(--c-muted)] break-words">{selected.judgingCriteria}</p>
                  </div>
                )}

                {selected.faqs && selected.faqs.length > 0 && (
                  <div className="space-y-2.5 pt-3 border-t border-[color:var(--c-line)]">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[color:var(--c-faint)]">FAQs</h4>
                    {selected.faqs.map((faq, idx) => (
                      <div key={idx} className="text-sm">
                        <p className="font-semibold break-words">{faq.question}</p>
                        <p className="text-[color:var(--c-muted)] mt-0.5 break-words">{faq.answer}</p>
                      </div>
                    ))}
                  </div>
                )}

                {selected.tags && selected.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {selected.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-[color:var(--c-line)] bg-[color:var(--c-soft)] px-3 py-1 text-xs font-medium text-[color:var(--c-muted)]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

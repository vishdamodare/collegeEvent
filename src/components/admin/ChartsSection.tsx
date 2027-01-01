"use client";

import { useState } from "react";
import { BarChart3, PieChart } from "lucide-react";

interface ChartsSectionProps {
  data: {
    dailyRegistrations: Array<{ label: string; value: number }>;
    topEvents: Array<{ name: string; value: number }>;
    categoryDistribution: Array<{ category: string; value: number }>;
  };
}

// Plot area in % of the chart box so dots, tooltip, and day labels align at every viewport width.
const PAD_L = 8;
const PAD_R = 4;
const PAD_T = 12;
const PAD_B = 12;

export function ChartsSection({ data }: ChartsSectionProps) {
  const [active, setActive] = useState<number | null>(null);

  const linePoints = data?.dailyRegistrations || [];
  const n = linePoints.length;
  const peak = Math.max(...linePoints.map((p) => p.value), 0);
  const maxVal = Math.max(4, Math.ceil(peak * 1.15));
  const weekTotal = linePoints.reduce((s, p) => s + p.value, 0);

  const xPct = (i: number) => (n > 1 ? PAD_L + (i * (100 - PAD_L - PAD_R)) / (n - 1) : 50);
  const yPct = (v: number) => PAD_T + (1 - v / maxVal) * (100 - PAD_T - PAD_B);
  const coords = linePoints.map((p, i) => ({ ...p, x: xPct(i), y: yPct(p.value) }));

  const linePath = coords.map((c, i) => `${i ? "L" : "M"} ${c.x} ${c.y}`).join(" ");
  const baseY = 100 - PAD_B;
  const areaPath = coords.length > 1 ? `${linePath} L ${coords[coords.length - 1].x} ${baseY} L ${coords[0].x} ${baseY} Z` : "";
  const ticks = [maxVal, Math.round(maxVal / 2), 0];
  const activePt = active !== null ? coords[active] : null;

  const categoryDistribution = data?.categoryDistribution || [];
  const total = categoryDistribution.reduce((acc, curr) => acc + curr.value, 0);
  const categoryRegistrations = categoryDistribution.map((cat) => ({
    category: cat.category,
    value: cat.value,
    percentage: total > 0 ? Math.round((cat.value / total) * 100) : 0,
  }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
      {/* 1. Registrations Over Time */}
      <section className="lg:col-span-2 rounded-2xl bg-[var(--desk-raised)] border border-[var(--desk-line)] p-4 sm:p-6 relative overflow-hidden">
        <div className="flex items-start justify-between gap-3 mb-5">
          <div className="min-w-0">
            <h2 className="text-[15.5px] sm:text-[16px] font-semibold text-[var(--ink)]">
              Registrations this week
            </h2>
            <p className="text-[12.5px] sm:text-[13px] text-[var(--ink-3)] mt-0.5">
              New sign-ups per day across your events
            </p>
          </div>
          <div className="shrink-0 rounded-xl border border-[var(--desk-line)] bg-[var(--desk-inset)] px-3 py-1.5 text-right">
            <p className="text-[17px] sm:text-[18px] font-bold text-[var(--ink)] tabular-nums leading-none">
              {weekTotal}
            </p>
            <p className="text-[10px] font-medium text-[var(--ink-3)] mt-1 uppercase tracking-wider">
              this week
            </p>
          </div>
        </div>

        {n === 0 ? (
          <div className="h-[180px] sm:h-[210px] flex flex-col items-center justify-center text-center px-4">
            <span className="w-10 h-10 rounded-xl bg-[var(--desk-overlay)] border border-[var(--desk-line)] flex items-center justify-center text-[var(--ink-3)] mb-2.5">
              <BarChart3 className="w-4.5 h-4.5" aria-hidden />
            </span>
            <p className="text-[13px] font-medium text-[var(--ink-2)]">No registration data yet</p>
            <p className="text-[12px] text-[var(--ink-3)] mt-0.5">Daily sign-ups will appear here once students register.</p>
          </div>
        ) : (
          <>
            <div className="relative h-[180px] sm:h-[210px] select-none" onMouseLeave={() => setActive(null)}>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full" aria-hidden>
                <defs>
                  <linearGradient id="chart-glow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-lime)" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="var(--color-lime)" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {ticks.map((t, i) => (
                  <line
                    key={i}
                    x1={PAD_L}
                    x2={100 - PAD_R}
                    y1={yPct(t)}
                    y2={yPct(t)}
                    stroke={t === 0 ? "var(--desk-line-strong)" : "var(--desk-line)"}
                    strokeDasharray={t === 0 ? undefined : "3 3"}
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
                {areaPath && <path d={areaPath} fill="url(#chart-glow)" />}
                {n > 1 && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="var(--color-lime)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                )}
              </svg>

              {/* Y-axis values */}
              {ticks.map((t, i) => (
                <span
                  key={i}
                  className="absolute left-0 -translate-y-1/2 text-[10.5px] font-medium text-[var(--ink-3)] tabular-nums"
                  style={{ top: `${yPct(t)}%` }}
                >
                  {t}
                </span>
              ))}

              {/* Vertical guide for hovered day */}
              {activePt && (
                <div
                  className="absolute top-[8%] bottom-[12%] w-px bg-[var(--desk-line-strong)] -translate-x-1/2 pointer-events-none"
                  style={{ left: `${activePt.x}%` }}
                />
              )}

              {/* Data points */}
              {coords.map((pt, i) => (
                <span
                  key={i}
                  aria-hidden
                  className={`absolute rounded-full border-[2.5px] border-[var(--color-lime)] bg-[var(--desk-raised)] -translate-x-1/2 -translate-y-1/2 pointer-events-none transition-[width,height] duration-150 ${
                    active === i ? "w-3.5 h-3.5" : "w-2.5 h-2.5"
                  }`}
                  style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                />
              ))}

              {/* Interactive columns */}
              {coords.map((pt, i) => {
                const half = n > 1 ? (100 - PAD_L - PAD_R) / (n - 1) / 2 : 50;
                return (
                  <button
                    key={i}
                    type="button"
                    aria-label={`${pt.label}: ${pt.value} signups`}
                    className="absolute top-0 bottom-0 cursor-crosshair focus:outline-none"
                    style={{ left: `${Math.max(0, pt.x - half)}%`, width: `${half * 2}%` }}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(null)}
                  />
                );
              })}

              {/* Tooltip */}
              {activePt && (
                <div
                  role="status"
                  className="absolute z-10 pointer-events-none bg-[var(--desk-overlay)] border border-[var(--desk-line-strong)] px-3 py-1.5 rounded-lg shadow-lg whitespace-nowrap"
                  style={{
                    left: `${activePt.x}%`,
                    top: `${activePt.y}%`,
                    transform: `translate(${active === 0 ? "-10%" : active === n - 1 ? "-90%" : "-50%"}, ${
                      activePt.y < 35 ? "14px" : "calc(-100% - 14px)"
                    })`,
                  }}
                >
                  <p className="text-[10.5px] text-[var(--ink-3)]">{activePt.label}</p>
                  <p className="text-[13.5px] font-bold text-[var(--color-lime)] tabular-nums">
                    {activePt.value} {activePt.value === 1 ? "signup" : "signups"}
                  </p>
                </div>
              )}
            </div>

            {/* X-axis day labels */}
            <div className="relative h-5 mt-2 text-[10px] font-bold text-[var(--ink-3)] uppercase tracking-wider">
              {coords.map((pt, i) => (
                <span
                  key={i}
                  className={`absolute -translate-x-1/2 transition-colors ${active === i ? "text-[var(--ink)]" : ""}`}
                  style={{ left: `${pt.x}%` }}
                >
                  {pt.label}
                </span>
              ))}
            </div>
          </>
        )}
      </section>

      {/* 2. Category Breakdown */}
      <section className="rounded-2xl bg-[var(--desk-raised)] border border-[var(--desk-line)] p-4 sm:p-6 flex flex-col justify-between gap-5">
        <div>
          <h2 className="text-[15.5px] sm:text-[16px] font-semibold text-[var(--ink)]">By category</h2>
          <p className="text-[12.5px] sm:text-[13px] text-[var(--ink-3)] mt-0.5">
            Where your registrations come from
          </p>
        </div>

        <div className="flex-1 flex flex-col justify-center">
          {categoryRegistrations.length === 0 ? (
            <div className="py-6 flex flex-col items-center justify-center text-center">
              <span className="w-10 h-10 rounded-xl bg-[var(--desk-overlay)] border border-[var(--desk-line)] flex items-center justify-center text-[var(--ink-3)] mb-2.5">
                <PieChart className="w-4.5 h-4.5" aria-hidden />
              </span>
              <p className="text-[13px] font-medium text-[var(--ink-2)]">No category data yet</p>
              <p className="text-[12px] text-[var(--ink-3)] mt-0.5 max-w-[24ch]">
                Breakdown appears once students register for your events.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5 max-h-[180px] overflow-y-auto pr-1">
              {categoryRegistrations.map((cat, idx) => (
                <div key={idx} className="space-y-1.5">
                  <div className="flex justify-between items-center text-[12.5px]">
                    <span className="font-semibold text-[var(--ink-2)] truncate pr-2">{cat.category}</span>
                    <span className="font-bold text-[var(--ink)] tabular-nums shrink-0">{cat.percentage}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[var(--desk-inset)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--color-lime)] transition-all duration-500"
                      style={{ width: `${cat.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-[var(--desk-line)] flex items-center justify-between gap-2">
          <span className="text-[12.5px] text-[var(--ink-3)]">Active registrations</span>
          <span className="text-[16px] sm:text-[18px] font-bold text-[var(--ink)] tabular-nums">
            {total} {total === 1 ? "Student" : "Students"}
          </span>
        </div>
      </section>
    </div>
  );
}

export default ChartsSection;

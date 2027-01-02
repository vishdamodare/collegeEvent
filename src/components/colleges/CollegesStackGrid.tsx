"use client";

import { useMemo, useState } from "react";
import { Building2 } from "lucide-react";
import { CollegeCard, type College } from "@/components/home/TrendingColleges";
import { ScrollStackGrid } from "@/components/shared/ScrollStackGrid";
import { SearchBar } from "@/components/shared/SearchBar";
import { buildCollegeAliases, parseSearchQuery, rankSearchColleges } from "@/lib/search-engine";

export function CollegesStackGrid({ colleges }: { colleges: College[] }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const parsed = parseSearchQuery(query);
    if (!parsed.normalized) return colleges;
    const ranked = rankSearchColleges(
      colleges.map((c) => {
        const eventNum = Number.parseInt(c.events, 10) || 0;
        const isUpcoming = /upcoming|live|active/i.test(c.events);
        return {
          slug: c.slug,
          name: c.name,
          short: c.short ?? "",
          area: c.loc,
          city: "",
          state: "",
          img: c.img,
          logo: c.logo,
          activeEvents: isUpcoming ? eventNum : 0,
          totalEvents: eventNum,
          categories: c.categories ? [c.categories] : [],
          aliases: buildCollegeAliases(c.name, c.short),
        };
      }),
      parsed,
    );
    const order = new Map(ranked.map((r, i) => [r.slug, i]));
    return colleges
      .filter((c) => order.has(c.slug))
      .sort((a, b) => (order.get(a.slug) ?? 0) - (order.get(b.slug) ?? 0));
  }, [colleges, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SearchBar
          placeholder="Search colleges by name, city, or abbreviation (e.g. IITB, Pune)..."
          defaultValue={query}
          onSearch={setQuery}
          debounceMs={200}
        />
        <p className="text-sm text-text-muted tabular-nums">
          Showing <strong className="text-text-main">{filtered.length}</strong>{" "}
          {filtered.length === 1 ? "college" : "colleges"}
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center text-text-faint space-y-2 rounded-3xl border border-dashed border-border bg-card">
          <Building2 className="w-10 h-10 mx-auto text-text-faint" />
          <p className="text-base font-bold text-text-main">No matching colleges found</p>
          <p className="text-sm text-text-muted">Try a different college name, city, or abbreviation.</p>
        </div>
      ) : (
        <ScrollStackGrid
          items={filtered}
          keyFor={(college) => college.slug}
          renderCard={(college, i) => <CollegeCard college={college} priority={i < 3} eager={i < 12} />}
        />
      )}
    </div>
  );
}

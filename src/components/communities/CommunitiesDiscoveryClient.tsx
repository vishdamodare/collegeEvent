"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  Filter,
  Flame,
  Plus,
  Search,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/utils/cn";
import { COMMUNITY_CATEGORIES } from "@/lib/communities";
import {
  listCommunities,
  type CommunityCardData,
  type CommunityFilterInput,
} from "@/actions/communities";
import { CommunityCard } from "@/components/communities/CommunityCard";

interface CommunitiesDiscoveryClientProps {
  initialItems: CommunityCardData[];
  initialTotal: number;
  initialHasMore: boolean;
  highlights: {
    userCollege: string | null;
    trending: CommunityCardData[];
    popular: CommunityCardData[];
    newlyCreated: CommunityCardData[];
    yourCollege: CommunityCardData[];
    recommended: CommunityCardData[];
  };
  isAuthenticated: boolean;
}

export function CommunitiesDiscoveryClient({
  initialItems,
  initialTotal,
  initialHasMore,
  highlights,
  isAuthenticated,
}: CommunitiesDiscoveryClientProps) {
  const [items, setItems] = useState<CommunityCardData[]>(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [page, setPage] = useState(1);

  const [q, setQ] = useState("");
  const [category, setCategory] = useState<string>("ALL");
  const [college, setCollege] = useState("");
  const [city, setCity] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [visibility, setVisibility] = useState<CommunityFilterInput["visibility"]>("ALL");
  const [sort, setSort] = useState<CommunityFilterInput["sort"]>("popular");
  const [showFilters, setShowFilters] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const catRef = useRef<HTMLDivElement>(null);
  const sortRef = useRef<HTMLDivElement>(null);

  const [isPending, startTransition] = useTransition();
  const isFirstMount = useRef(true);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (catRef.current && !catRef.current.contains(e.target as Node)) setCatOpen(false);
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) setSortOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const hasActiveFilters =
    q.trim() !== "" ||
    category !== "ALL" ||
    college.trim() !== "" ||
    city.trim() !== "" ||
    stateFilter.trim() !== "" ||
    visibility !== "ALL" ||
    sort !== "popular";

  const fetchFiltered = useCallback(
    (nextPage: number, append: boolean) => {
      startTransition(async () => {
        const res = await listCommunities({
          q,
          category,
          college,
          city,
          state: stateFilter,
          visibility,
          sort,
          page: nextPage,
          limit: 12,
        });
        setItems((prev) => (append ? [...prev, ...res.items] : res.items));
        setTotal(res.total);
        setHasMore(res.hasMore);
        setPage(nextPage);
      });
    },
    [q, category, college, city, stateFilter, visibility, sort]
  );

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    const timer = setTimeout(() => {
      fetchFiltered(1, false);
    }, 220);
    return () => clearTimeout(timer);
  }, [fetchFiltered]);

  const resetFilters = () => {
    setQ("");
    setCategory("ALL");
    setCollege("");
    setCity("");
    setStateFilter("");
    setVisibility("ALL");
    setSort("popular");
  };

  return (
    <div className="min-h-screen pb-24">
      {/* Clean Header matching CollegeEvent's Events & Colleges rhythm */}
      <section className="pt-28 pb-6 sm:pt-32 sm:pb-8 border-b border-[var(--color-border)]">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-10 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-4xl md:text-5xl font-extrabold font-[family-name:var(--font-anton)] tracking-tight text-[var(--color-text-main)]">
                Communities
              </h1>
              <p className="mt-2 text-[15px] sm:text-[17px] text-[var(--color-text-muted)] max-w-xl">
                College clubs, student councils and campus communities across India.
              </p>
            </div>

            <div className={cn(
              "gap-2.5 shrink-0",
              isAuthenticated ? "grid grid-cols-2 sm:flex sm:items-center" : "flex items-center"
            )}>
              {isAuthenticated && (
                <Link
                  href="/my-communities"
                  className="h-10 px-3.5 sm:px-4 rounded-full bg-[var(--color-card)] border border-[var(--color-border)] hover:border-[var(--color-border-bright)] text-[12.5px] sm:text-[13px] font-semibold text-[var(--color-text-main)] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Users className="w-4 h-4 text-[#A78BFA] shrink-0" />
                  My Communities
                </Link>
              )}
              <Link
                href="/communities/create"
                className="h-10 px-3.5 sm:px-4 rounded-full bg-[var(--color-lime)] text-[#0B0B08] hover:opacity-90 text-[12.5px] sm:text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-opacity whitespace-nowrap"
              >
                <Plus className="w-4 h-4 shrink-0" />
                Create Community
              </Link>
            </div>
          </div>

          {/* Search + Category Dropdown/Filters Row */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--color-text-faint)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search communities, clubs, or colleges..."
                className="w-full h-11 pl-11 pr-9 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] focus:border-[#8B5CF6] focus:outline-none text-[14px] text-[var(--color-text-main)] placeholder:text-[var(--color-text-faint)]"
              />
              {q && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQ("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-[var(--color-text-faint)] hover:text-[var(--color-text-main)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] sm:flex sm:items-center gap-2">
              {/* Custom Category Dropdown */}
              <div ref={catRef} className="relative min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setCatOpen((v) => !v);
                    setSortOpen(false);
                  }}
                  className={cn(
                    "w-full sm:w-48 h-11 px-3.5 rounded-2xl bg-[var(--color-card)] border text-[13px] sm:text-[13.5px] font-medium text-[var(--color-text-main)] flex items-center justify-between gap-2 cursor-pointer transition-colors",
                    catOpen || category !== "ALL"
                      ? "border-[#8B5CF6]/60"
                      : "border-[var(--color-border)] hover:border-[var(--color-border-bright)]"
                  )}
                >
                  <span className="truncate">
                    {category === "ALL" ? "All Categories" : category}
                  </span>
                  <ChevronDown
                    className={cn(
                      "w-4 h-4 text-[var(--color-text-faint)] shrink-0 transition-transform duration-200",
                      catOpen && "rotate-180"
                    )}
                  />
                </button>

                {catOpen && (
                  <div className="absolute left-0 mt-2 w-64 max-w-[calc(100vw-2rem)] z-40 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border-bright)] shadow-2xl overflow-hidden">
                    <div className="max-h-72 overflow-y-auto py-1.5">
                      {(["ALL", ...COMMUNITY_CATEGORIES] as const).map((cat) => {
                        const selected = category === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              setCategory(cat);
                              setCatOpen(false);
                            }}
                            className={cn(
                              "w-full px-3.5 py-2.5 text-left text-[13px] flex items-center justify-between gap-2 transition-colors cursor-pointer",
                              selected
                                ? "bg-[#8B5CF6]/15 text-[var(--color-text-main)] font-semibold"
                                : "text-[var(--color-text-muted)] hover:bg-[var(--color-card-hover)] hover:text-[var(--color-text-main)]"
                            )}
                          >
                            <span className="truncate">
                              {cat === "ALL" ? "All Categories" : cat}
                            </span>
                            {selected && <Check className="w-3.5 h-3.5 text-[#A78BFA] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Custom Sort Dropdown */}
              <div ref={sortRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setSortOpen((v) => !v);
                    setCatOpen(false);
                  }}
                  className={cn(
                    "h-11 px-3 sm:px-3.5 rounded-2xl bg-[var(--color-card)] border text-[13px] sm:text-[13.5px] font-medium text-[var(--color-text-main)] flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap",
                    sortOpen
                      ? "border-[#8B5CF6]/60"
                      : "border-[var(--color-border)] hover:border-[var(--color-border-bright)]"
                  )}
                >
                  <span>
                    {sort === "popular"
                      ? "Popular"
                      : sort === "trending"
                        ? "Trending"
                        : sort === "active"
                          ? "Active"
                          : "Newest"}
                  </span>
                  <ChevronDown
                    className={cn(
                      "w-4 h-4 text-[var(--color-text-faint)] transition-transform duration-200",
                      sortOpen && "rotate-180"
                    )}
                  />
                </button>

                {sortOpen && (
                  <div className="absolute right-0 mt-2 w-44 z-40 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border-bright)] shadow-2xl overflow-hidden py-1.5">
                    {(
                      [
                        ["popular", "Popular"],
                        ["trending", "Trending"],
                        ["active", "Recently Active"],
                        ["new", "Newest"],
                      ] as const
                    ).map(([val, label]) => {
                      const selected = sort === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => {
                            setSort(val);
                            setSortOpen(false);
                          }}
                          className={cn(
                            "w-full px-3.5 py-2 text-left text-[13px] flex items-center justify-between gap-2 transition-colors cursor-pointer",
                            selected
                              ? "bg-[#8B5CF6]/15 text-[var(--color-text-main)] font-semibold"
                              : "text-[var(--color-text-muted)] hover:bg-[var(--color-card-hover)] hover:text-[var(--color-text-main)]"
                          )}
                        >
                          <span>{label}</span>
                          {selected && <Check className="w-3.5 h-3.5 text-[#A78BFA] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                aria-label="Toggle filters"
                className={cn(
                  "h-11 px-3 sm:px-3.5 rounded-2xl border text-[13px] sm:text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors",
                  showFilters
                    ? "bg-[#8B5CF6]/15 border-[#8B5CF6]/40 text-[var(--color-text-main)]"
                    : "bg-[var(--color-card)] border-[var(--color-border)] text-[var(--color-text-muted)]"
                )}
              >
                <Filter className="w-4 h-4 shrink-0" />
                <span className="hidden xs:inline sm:inline">Filters</span>
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="col-span-3 sm:col-span-1 h-10 sm:h-11 px-3 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] text-[13px] text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> Reset
                </button>
              )}
            </div>
          </div>

          {showFilters && (
            <div className="p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                placeholder="College / University"
                className="h-10 px-3 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13px] text-[var(--color-text-main)] placeholder:text-[var(--color-text-faint)]"
              />
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City (e.g. Mumbai)"
                className="h-10 px-3 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13px] text-[var(--color-text-main)] placeholder:text-[var(--color-text-faint)]"
              />
              <input
                type="text"
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
                placeholder="State (e.g. Maharashtra)"
                className="h-10 px-3 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13px] text-[var(--color-text-main)] placeholder:text-[var(--color-text-faint)]"
              />
              <select
                value={visibility}
                onChange={(e) =>
                  setVisibility(e.target.value as CommunityFilterInput["visibility"])
                }
                aria-label="Visibility filter"
                className="h-10 px-3 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13px] text-[var(--color-text-main)]"
              >
                <option value="ALL">All Access Types</option>
                <option value="PUBLIC">Public (Instant Join)</option>
                <option value="APPROVAL_REQUIRED">Approval Required</option>
                <option value="PRIVATE">Private (Invite Only)</option>
              </select>
            </div>
          )}
        </div>
      </section>

      <div className="max-w-[1360px] mx-auto px-5 sm:px-10 mt-8 space-y-10">
        {/* Highlight Shelves (only when enough distinct communities exist) */}
        {!hasActiveFilters && total >= 4 && (
          <>
            {highlights.yourCollege.length > 0 && (
              <ShelfSection
                icon={<Users className="w-4 h-4 text-[#8B5CF6]" />}
                title={`Communities at ${highlights.userCollege ?? "Your College"}`}
                items={highlights.yourCollege}
                isAuthenticated={isAuthenticated}
              />
            )}

            {highlights.recommended.length > 0 && (
              <ShelfSection
                icon={<Sparkles className="w-4 h-4 text-[var(--color-butter)]" />}
                title="Recommended for You"
                items={highlights.recommended}
                isAuthenticated={isAuthenticated}
              />
            )}

            {highlights.trending.length >= 2 && (
              <ShelfSection
                icon={<Flame className="w-4 h-4 text-[var(--color-coral)]" />}
                title="Trending Communities"
                items={highlights.trending}
                isAuthenticated={isAuthenticated}
              />
            )}

            {total >= 6 && highlights.newlyCreated.length >= 2 && (
              <ShelfSection
                icon={<TrendingUp className="w-4 h-4 text-[var(--color-lime)]" />}
                title="New Communities"
                items={highlights.newlyCreated}
                isAuthenticated={isAuthenticated}
              />
            )}
          </>
        )}

        {/* Main Directory */}
        <section id="explore-communities">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[19px] sm:text-[22px] font-bold font-[family-name:var(--font-anton)] text-[var(--color-text-main)]">
              {hasActiveFilters ? "Results" : "Explore Communities"}{" "}
              <span className="text-[14px] font-sans font-normal text-[var(--color-text-faint)] ml-1.5">
                ({total})
              </span>
            </h2>
          </div>

          {isPending && items.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-[300px] rounded-[24px] bg-[var(--color-card)] border border-[var(--color-border)] animate-pulse"
                />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)] p-10 text-center">
              <Users className="w-10 h-10 mx-auto text-[var(--color-text-faint)] mb-3" />
              <h3 className="text-[17px] font-bold text-[var(--color-text-main)]">
                No communities match your filters
              </h3>
              <p className="mt-1 text-[13.5px] text-[var(--color-text-muted)]">
                Try clearing your filters or create one from the Organizer Console.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-4 py-2 rounded-full bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13px] font-semibold cursor-pointer"
                  >
                    Reset filters
                  </button>
                )}
                <Link
                  href="/communities/create"
                  className="px-5 py-2 rounded-full bg-[var(--color-lime)] text-[#0B0B08] text-[13px] font-bold"
                >
                  Create Community
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {items.map((community) => (
                  <CommunityCard
                    key={community.id}
                    community={community}
                    isAuthenticated={isAuthenticated}
                  />
                ))}
              </div>

              {hasMore && (
                <div className="mt-8 flex justify-center">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => fetchFiltered(page + 1, true)}
                    className="px-6 py-2.5 rounded-full bg-[var(--color-card)] border border-[var(--color-border)] hover:border-[var(--color-border-bright)] text-[13.5px] font-semibold text-[var(--color-text-main)] cursor-pointer disabled:opacity-50"
                  >
                    {isPending ? "Loading..." : "Load More"}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function ShelfSection({
  icon,
  title,
  items,
  isAuthenticated,
}: {
  icon: React.ReactNode;
  title: string;
  items: CommunityCardData[];
  isAuthenticated: boolean;
}) {
  return (
    <section>
      <div className="flex items-center gap-2 mb-4">
        {icon}
        <h2 className="text-[19px] sm:text-[22px] font-bold font-[family-name:var(--font-anton)] text-[var(--color-text-main)]">
          {title}
        </h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {items.map((c) => (
          <CommunityCard key={c.id} community={c} isAuthenticated={isAuthenticated} />
        ))}
      </div>
    </section>
  );
}

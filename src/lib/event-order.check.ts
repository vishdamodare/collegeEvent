// Run: ./node_modules/.bin/tsx src/lib/event-order.check.ts
import assert from "node:assert/strict";
import { matchesExploreFilters, orderEventsForExplore, partitionExpiredLast, type OrderableEvent } from "./event-order";

// 20 Dec 2026 18:18 UTC = 20 Dec 2026 23:48 IST
const NOW = new Date("2026-12-20T18:18:00.000Z").getTime();

const mk = (
  id: string,
  date: string,
  opts: { end?: string; closed?: boolean; status?: string; createdAt?: string; title?: string } = {},
): OrderableEvent => ({
  id,
  title: opts.title ?? id,
  status: opts.status ?? "PUBLISHED",
  isClosed: opts.closed ?? false,
  date: new Date(date),
  createdAt: new Date(opts.createdAt ?? date),
  details: opts.end ? { schedule: { end: opts.end } } : null,
});

const events: OrderableEvent[] = [
  mk("expired-dec15", "2026-12-15T04:30:00.000Z"),
  mk("expired-dec17", "2026-12-17T02:00:00.000Z"),
  mk("upcoming-jan10", "2027-01-10T03:30:00.000Z"),
  mk("closed-jan05", "2027-01-05T03:30:00.000Z", { closed: true }),
  mk("ongoing-dec20", "2026-12-20T03:30:00.000Z", { end: "2027-01-30T12:30:00.000Z" }),
  mk("upcoming-dec21", "2026-12-21T03:30:00.000Z", { end: "2026-12-21T12:30:00.000Z" }),
  mk("completed-future", "2027-01-20T03:30:00.000Z", { status: "COMPLETED" }),
];

// Default ("date") order: ongoing first, then upcoming ascending, then expired/closed/completed at the bottom (most recent first)
const byDate = orderEventsForExplore(events, "date", NOW).map((e) => e.id);
assert.deepEqual(byDate, [
  "ongoing-dec20",
  "upcoming-dec21",
  "upcoming-jan10",
  "completed-future",
  "closed-jan05",
  "expired-dec17",
  "expired-dec15",
]);

// Alphabetical / newest / oldest still keep expired at the bottom
const alpha = orderEventsForExplore(events, "alphabetical", NOW).map((e) => e.id);
assert.deepEqual(alpha.slice(0, 3), ["ongoing-dec20", "upcoming-dec21", "upcoming-jan10"]);
assert.equal(new Set(alpha.slice(3)).size, 4);
assert.ok(alpha.slice(3).includes("expired-dec15"));
assert.ok(alpha.slice(3).includes("closed-jan05"));

// Search partition preserves rank within active and pushes expired below
const ranked = [events[0], events[2], events[4], events[1]]; // expired-15, jan10, ongoing-20, expired-17
assert.deepEqual(
  partitionExpiredLast(ranked, NOW).map((e) => e.id),
  ["upcoming-jan10", "ongoing-dec20", "expired-dec15", "expired-dec17"],
);

// Filters
assert.deepEqual(
  events.filter((e) => matchesExploreFilters(e, { status: "open", now: NOW })).map((e) => e.id),
  ["upcoming-jan10", "ongoing-dec20", "upcoming-dec21"],
);
assert.deepEqual(
  events.filter((e) => matchesExploreFilters(e, { timeframe: "today", now: NOW })).map((e) => e.id),
  ["ongoing-dec20"],
);
assert.deepEqual(
  events.filter((e) => matchesExploreFilters(e, { timeframe: "week", now: NOW })).map((e) => e.id),
  ["ongoing-dec20", "upcoming-dec21"],
);
assert.deepEqual(
  events.filter((e) => matchesExploreFilters(e, { timeframe: "past", now: NOW })).map((e) => e.id),
  ["expired-dec15", "expired-dec17", "closed-jan05", "completed-future"],
);

console.log("event-order: all checks passed");

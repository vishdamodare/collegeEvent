// Run: ./node_modules/.bin/tsx src/lib/event-order.check.ts
import assert from "node:assert/strict";
import { getEventLifecycleStatus, hasEnded, isEventExpired } from "./event-flags";
import {
  getUpcomingPriorityBucket,
  matchesExploreFilters,
  orderEventsForExplore,
  partitionExpiredLast,
  type OrderableEvent,
} from "./event-order";

// 20 Dec 2026 08:30 UTC = 20 Dec 2026 14:00 IST
const NOW = new Date("2026-12-20T08:30:00.000Z").getTime();

const mk = (
  id: string,
  date: string,
  opts: { end?: string; closed?: boolean; status?: string; createdAt?: string; title?: string; location?: string; timezone?: string } = {},
): OrderableEvent => ({
  id,
  title: opts.title ?? id,
  status: opts.status ?? "PUBLISHED",
  isClosed: opts.closed ?? false,
  date: new Date(date),
  createdAt: new Date(opts.createdAt ?? date),
  location: opts.location ?? "Mumbai, Maharashtra",
  details: opts.end || opts.timezone ? { schedule: { end: opts.end, timezone: opts.timezone } } : null,
});

// --- Lifecycle Scenarios (Section 9) ---
// 1. Event starts tomorrow -> UPCOMING
assert.equal(getEventLifecycleStatus(mk("tomorrow", "2026-12-21T04:30:00.000Z"), null, NOW), "UPCOMING");
// 2. Event starts today (16:00 IST = 10:30 UTC > 08:30 UTC) -> UPCOMING until start time
assert.equal(getEventLifecycleStatus(mk("today-later", "2026-12-20T10:30:00.000Z"), null, NOW), "UPCOMING");
// 3. Event is currently running (10:00 IST - 15:00 IST) -> ONGOING
const running = mk("running", "2026-12-20T04:30:00.000Z", { end: "2026-12-20T09:30:00.000Z" });
assert.equal(getEventLifecycleStatus(running, running.details, NOW), "ONGOING");
assert.equal(hasEnded(running.date, running.details, NOW), false);
// 4. Event ended 1 minute ago (08:29 UTC) -> EXPIRED
const ended1m = mk("ended-1m", "2026-12-20T04:30:00.000Z", { end: "2026-12-20T08:29:00.000Z" });
assert.equal(getEventLifecycleStatus(ended1m, ended1m.details, NOW), "EXPIRED");
assert.equal(hasEnded(ended1m.date, ended1m.details, NOW), true);
// 5. Event ended yesterday -> EXPIRED
assert.equal(getEventLifecycleStatus(mk("ended-yest", "2026-12-19T04:30:00.000Z"), null, NOW), "EXPIRED");
// 6. Event ended 30 days ago -> EXPIRED
assert.equal(getEventLifecycleStatus(mk("ended-30d", "2026-11-20T04:30:00.000Z"), null, NOW), "EXPIRED");
// 7. Event cancelled by organiser (even with future date) -> CANCELLED
const cancelledFuture = mk("cancelled-future", "2027-01-15T04:30:00.000Z", { status: "CANCELLED" });
assert.equal(getEventLifecycleStatus(cancelledFuture, null, NOW), "CANCELLED");
assert.equal(isEventExpired(cancelledFuture, null, NOW), true);
// 8. Multi-day event in progress -> ONGOING
const multiday = mk("multiday", "2026-12-19T04:30:00.000Z", { end: "2026-12-22T12:30:00.000Z" });
assert.equal(getEventLifecycleStatus(multiday, multiday.details, NOW), "ONGOING");
// 9. Different timezone (America/New_York):
// - 2026-12-20T04:00:00Z is Dec 19 11:00 PM EST -> by 08:30Z (Dec 20 3:30 AM EST) it has ended -> EXPIRED
// - 2026-12-20T06:00:00Z is Dec 20 01:00 AM EST -> at 08:30Z (Dec 20 3:30 AM EST) it is still Dec 20 in NY -> ONGOING
const nyEnded = mk("ny-ended", "2026-12-20T04:00:00.000Z", { timezone: "America/New_York" });
const nyOngoing = mk("ny-ongoing", "2026-12-20T06:00:00.000Z", { timezone: "America/New_York" });
assert.equal(getEventLifecycleStatus(nyEnded, nyEnded.details, NOW), "EXPIRED");
assert.equal(getEventLifecycleStatus(nyOngoing, nyOngoing.details, NOW), "ONGOING");
// 10. Missing end time on same IST day -> ONGOING until 23:59:59.999 IST
const noEndToday = mk("no-end-today", "2026-12-20T04:30:00.000Z");
assert.equal(getEventLifecycleStatus(noEndToday, null, NOW), "ONGOING");

// --- Ranking Scenarios ---
const events: OrderableEvent[] = [
  mk("expired-dec15", "2026-12-15T04:30:00.000Z", { location: "Pune, Maharashtra" }),
  mk("expired-dec17", "2026-12-17T02:00:00.000Z", { end: "2026-12-17T10:00:00.000Z", location: "Mumbai" }),
  mk("cancelled-jan15", "2027-01-15T04:30:00.000Z", { status: "CANCELLED" }),
  mk("upcoming-jan10", "2027-01-10T03:30:00.000Z"),
  mk("closed-jan05", "2027-01-05T03:30:00.000Z", { closed: true }),
  mk("ongoing-dec20", "2026-12-20T03:30:00.000Z", { end: "2027-01-30T12:30:00.000Z" }),
  mk("upcoming-dec21", "2026-12-21T03:30:00.000Z", { end: "2026-12-21T12:30:00.000Z" }),
  mk("completed-future", "2027-01-20T03:30:00.000Z", { status: "COMPLETED" }),
];

// Default ("date") order: ongoing -> upcoming ascending -> expired (most recent first) -> cancelled
const byDate = orderEventsForExplore(events, "date", NOW).map((e) => e.id);
assert.deepEqual(byDate, [
  "ongoing-dec20",
  "upcoming-dec21",
  "upcoming-jan10",
  "completed-future",
  "closed-jan05",
  "expired-dec17",
  "expired-dec15",
  "cancelled-jan15",
]);

// Alphabetical / newest / oldest still keep active > expired > cancelled
const alpha = orderEventsForExplore(events, "alphabetical", NOW).map((e) => e.id);
assert.deepEqual(alpha.slice(0, 3), ["ongoing-dec20", "upcoming-dec21", "upcoming-jan10"]);
assert.equal(alpha[alpha.length - 1], "cancelled-jan15");

// Search partition preserves rank within active, then expired, then cancelled
const ranked = [events[0], events[2], events[3], events[5], events[1]];
assert.deepEqual(
  partitionExpiredLast(ranked, NOW).map((e) => e.id),
  ["upcoming-jan10", "ongoing-dec20", "expired-dec15", "expired-dec17", "cancelled-jan15"],
);

// Upcoming priority buckets
assert.equal(getUpcomingPriorityBucket(events[5], NOW), 0); // ongoing
assert.equal(getUpcomingPriorityBucket(mk("today-b", "2026-12-20T12:00:00.000Z"), NOW), 1); // today
assert.equal(getUpcomingPriorityBucket(events[6], NOW), 2); // tomorrow (dec 21)
assert.equal(getUpcomingPriorityBucket(mk("week-b", "2026-12-25T10:00:00.000Z"), NOW), 3); // next 7d
assert.equal(getUpcomingPriorityBucket(events[3], NOW), 4); // next 30d (jan 10)
assert.equal(getUpcomingPriorityBucket(mk("later-b", "2027-03-01T10:00:00.000Z"), NOW), 5); // later

// Filters (including city & year)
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
assert.deepEqual(
  events.filter((e) => matchesExploreFilters(e, { city: "Pune", now: NOW })).map((e) => e.id),
  ["expired-dec15"],
);
assert.deepEqual(
  events.filter((e) => matchesExploreFilters(e, { year: "2026", now: NOW })).map((e) => e.id),
  ["expired-dec15", "expired-dec17", "ongoing-dec20", "upcoming-dec21"],
);

console.log("event-order: all checks passed");

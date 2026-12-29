import { NextRequest, NextResponse } from "next/server";
import { runPlatformSearch } from "@/lib/search-index";

// Per-serverless-instance sliding-window rate limit (60 requests / 60s per IP).
// Note: not globally enforced across multiple serverless instances.
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 60;
const hitsByIp = new Map<string, number[]>();

function isRateLimited(ip: string, now: number): boolean {
  const prev = hitsByIp.get(ip) ?? [];
  const recent = prev.filter((ts) => now - ts < RATE_WINDOW_MS);
  recent.push(now);
  if (hitsByIp.size > 2000) {
    for (const [key, timestamps] of hitsByIp) {
      if (timestamps.length === 0 || now - timestamps[timestamps.length - 1] >= RATE_WINDOW_MS) {
        hitsByIp.delete(key);
      }
    }
    if (hitsByIp.size > 2000) hitsByIp.clear();
  }
  hitsByIp.set(ip, recent);
  return recent.length > RATE_MAX;
}

export async function GET(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    if (isRateLimited(ip, Date.now())) {
      return NextResponse.json(
        { error: "Too many search requests. Please slow down." },
        {
          status: 429,
          headers: {
            "Retry-After": "60",
            "X-Content-Type-Options": "nosniff",
          },
        },
      );
    }

    const { searchParams } = new URL(req.url);
    const rawQ = (searchParams.get("q") ?? "").replace(/[\u0000-\u001F\u007F]/g, " ");
    const q = rawQ.trim().slice(0, 120);
    const mode = searchParams.get("mode") === "suggest" ? "suggest" : "full";

    if (!q) {
      return NextResponse.json(
        {
          query: "",
          primaryCategory: "events",
          wantsCollege: false,
          wantsEvent: false,
          events: [],
          colleges: [],
          totalEvents: 0,
          totalColleges: 0,
          suggestions: { categories: [], locations: [] },
        },
        { headers: { "X-Content-Type-Options": "nosniff" } },
      );
    }

    const eventLimit =
      Number.parseInt(searchParams.get("eventLimit") ?? "", 10) || (mode === "suggest" ? 5 : 12);
    const collegeLimit =
      Number.parseInt(searchParams.get("collegeLimit") ?? "", 10) || (mode === "suggest" ? 4 : 12);
    const eventPage = Number.parseInt(searchParams.get("eventPage") ?? "", 10) || 1;
    const collegePage = Number.parseInt(searchParams.get("collegePage") ?? "", 10) || 1;

    const result = await runPlatformSearch(q, {
      eventLimit,
      collegeLimit,
      eventPage,
      collegePage,
    });

    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("GET /api/search failed:", err);
    return NextResponse.json(
      { error: "Search failed. Please try again." },
      { status: 500, headers: { "X-Content-Type-Options": "nosniff" } },
    );
  }
}

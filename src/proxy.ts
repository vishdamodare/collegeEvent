import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { prisma } from "@/lib/prisma";
import { campusBySlug } from "@/lib/campuses";
import { allCampuses } from "@/lib/colleges";

// Unmatched internal path: rewriting here renders app/not-found.tsx with a real 404 status
const NOT_FOUND_PATH = "/__not-found";

// Short-lived per-instance cache of verified public slugs so warm /events/[slug], /colleges/[slug],
// and /communities/[slug] requests avoid a blocking Neon round-trip while unknown slugs return real 404s.
const SLUG_CACHE_TTL_MS = 60_000;
const knownEventSlugs = new Map<string, number>();
const knownCollegeSlugs = new Map<string, number>();
const knownCommunitySlugs = new Map<string, number>();

function hasFreshSlug(cache: Map<string, number>, key: string, now: number): boolean {
  const exp = cache.get(key);
  if (!exp) return false;
  if (exp <= now) {
    cache.delete(key);
    return false;
  }
  return true;
}

function rememberSlug(cache: Map<string, number>, key: string, now: number): void {
  if (cache.size > 1000) cache.clear();
  cache.set(key, now + SLUG_CACHE_TTL_MS);
}

/**
 * Event, college, and community pages stream (loading.tsx), and a streamed response is committed to 200 before
 * the page can call notFound(). Checking that the slug exists here lets missing pages return a real HTTP 404.
 * Only GET/HEAD: server actions POST to these URLs and must pass through untouched.
 */
async function missingPublicPage(request: NextRequest): Promise<boolean> {
  if (request.method !== "GET" && request.method !== "HEAD") return false;
  const [, section, slug, extra] = request.nextUrl.pathname.split("/");
  if (!slug || extra !== undefined) return false;
  const now = Date.now();

  if (section === "colleges") {
    if (campusBySlug(slug) || hasFreshSlug(knownCollegeSlugs, slug, now)) return false;
    try {
      const exists = !!campusBySlug(slug, await allCampuses());
      if (exists) rememberSlug(knownCollegeSlugs, slug, now);
      return !exists;
    } catch {
      return false; // DB hiccup: let the page decide
    }
  }

  if (section === "events") {
    if (slug === "past") return false;
    const decoded = decodeURIComponent(slug);
    if (hasFreshSlug(knownEventSlugs, decoded, now)) return false;
    try {
      // Existence only (drafts still reach the page, which handles organizer previews itself)
      const exists = !!(await prisma.event.findUnique({ where: { slug: decoded }, select: { id: true } }));
      if (exists) rememberSlug(knownEventSlugs, decoded, now);
      return !exists;
    } catch {
      return false; // DB hiccup: let the page render rather than wrongly 404 a real event
    }
  }

  if (section === "communities") {
    if (slug === "create") return false;
    const decoded = decodeURIComponent(slug);
    if (hasFreshSlug(knownCommunitySlugs, decoded, now)) return false;
    try {
      const exists = !!(await prisma.community.findUnique({ where: { slug: decoded }, select: { id: true } }));
      if (exists) rememberSlug(knownCommunitySlugs, decoded, now);
      return !exists;
    } catch {
      return false;
    }
  }

  return false;
}

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;

  if (await missingPublicPage(request)) {
    return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url));
  }

  // Handles the "__Secure-" prefix Better Auth adds on HTTPS (cookie names are case-sensitive)
  const sessionToken = getSessionCookie(request);

  // Homepage split: logged-out visitors get the cached app/page.tsx; anyone with a session cookie gets the
  // per-request app/home-live (role redirects, student recommendations). The URL stays "/".
  if (path === "/") {
    if (!sessionToken) return NextResponse.next();
    const live = request.nextUrl.clone();
    live.pathname = "/home-live";
    return NextResponse.rewrite(live);
  }

  // Protected routes requiring an active session
  const isProtectedRoute =
    path.startsWith("/dashboard") ||
    path.startsWith("/admin") ||
    path.startsWith("/superadmin") ||
    path.startsWith("/pending-approval") ||
    path === "/signup/student-onboarding";

  // 1. Redirect unauthenticated visitors attempting to access protected pages to /login
  if (!sessionToken && isProtectedRoute) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", path);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/dashboard/:path*",
    "/admin/:path*",
    "/superadmin/:path*",
    "/pending-approval",
    "/signup/student-onboarding",
    "/events/:slug",
    "/colleges/:slug",
    "/communities/:slug",
  ],
};

export default proxy;

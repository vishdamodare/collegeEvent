import { cache } from "react";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

/**
 * Request-memoized Better Auth session lookup so nested layouts, pages, and
 * server actions share a single session verification query per request.
 */
export const getRequestSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});

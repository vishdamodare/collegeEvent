import type { Metadata } from "next";
import { HomePage } from "./HomePage";

// Logged-out homepage: identical for every visitor, so it is cached (CDN on Vercel) and rebuilt at most every 1h.
// Publishing/editing an event also refreshes it at once (revalidatePath("/") in actions/admin.ts).
// Visitors with a session cookie never get this page: src/proxy.ts rewrites them to /home-live.
export const revalidate = 3600;

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return <HomePage personal={false} />;
}

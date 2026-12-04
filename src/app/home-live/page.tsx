import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { HomePage } from "../HomePage";

// The homepage for visitors with a session cookie (src/proxy.ts rewrites "/" here; the URL stays "/").
// Per request, never cached: role redirects and student recommendations depend on who is asking.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  robots: { index: false, follow: true },
};

export default async function LiveHome() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (session?.user?.role === "SUPER_ADMIN") redirect("/superadmin");
  if (session?.user?.role === "ORGANIZER") redirect("/admin");

  return <HomePage personal />;
}

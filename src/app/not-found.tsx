import Link from "next/link";
import { ArrowRight, Home } from "lucide-react";
import { ConnectionStateCard } from "@/components/shared/ConnectionStateCard";

export const metadata = {
  title: "404 — Page Not Found | CollegeEvent",
};

export default function NotFound() {
  return (
    <ConnectionStateCard
      badge="ROUTE · 404"
      stamp="UNLISTED"
      code="404"
      title="This pass isn't on the lineup."
      description="The fest link, campus page, or route you opened doesn't exist or may have wrapped up."
      actions={
        <>
          <Link
            href="/events"
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#DC2229] px-4 py-2.5 text-[13.5px] font-bold text-white transition hover:brightness-95"
          >
            Browse events
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#0A1024]/18 bg-white px-4 py-2.5 text-[13.5px] font-semibold text-[#0A1024] transition hover:bg-[#E8ECF7]"
          >
            <Home className="w-4 h-4" />
            Home
          </Link>
        </>
      }
    />
  );
}

"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Home, RefreshCw } from "lucide-react";
import { ConnectionStateCard } from "@/components/shared/ConnectionStateCard";
import { OfflineSceneAnimation } from "@/components/shared/OfflineSceneAnimation";
import { useIsOffline } from "@/lib/use-is-offline";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const offline = useIsOffline();

  useEffect(() => {
    console.error(error);
  }, [error]);

  useEffect(() => {
    const handleOnline = () => reset();
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, [reset]);

  if (offline) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-background px-4 py-12 text-text-main">
        <OfflineSceneAnimation onRecovered={() => reset()} />
      </main>
    );
  }

  return (
    <ConnectionStateCard
      badge="TEMP · GLITCH"
      stamp="PAUSED"
      code="ERR"
      title="Something interrupted this pass."
      description="We couldn't load this route right now. Try reloading or jump back to the events feed."
      actions={
        <>
          <button
            type="button"
            onClick={() => reset()}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#DC2229] px-4 py-2.5 text-[13.5px] font-bold text-white transition hover:brightness-95 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Try again
          </button>
          <Link
            href="/events"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#0A1024]/18 bg-white px-4 py-2.5 text-[13.5px] font-semibold text-[#0A1024] transition hover:bg-[#E8ECF7]"
          >
            <Home className="w-4 h-4" />
            Events
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </>
      }
    />
  );
}

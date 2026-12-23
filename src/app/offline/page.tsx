"use client";

import { useEffect } from "react";
import { OfflineSceneAnimation } from "@/components/shared/OfflineSceneAnimation";

export default function OfflinePage() {
  useEffect(() => {
    const onOnline = () => {
      window.location.assign("/");
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, []);

  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4 py-12 text-text-main">
      <OfflineSceneAnimation onRecovered={() => window.location.assign("/")} />
    </main>
  );
}

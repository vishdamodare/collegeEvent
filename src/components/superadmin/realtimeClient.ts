"use client";

import { createRealtimeClient, type RealtimeClient, type SealedLiveQuery } from "@neon/realtime/client";
import type { CountRow, OnlineUserRow } from "@/lib/realtime";

export interface SuperAdminSealedBundle {
  onlineUsers: SealedLiveQuery<OnlineUserRow>;
  userCount: SealedLiveQuery<CountRow>;
  registrationCount: SealedLiveQuery<CountRow>;
  checkedInCount: SealedLiveQuery<CountRow>;
}

let cachedClient: RealtimeClient | undefined;

export function getSuperAdminRealtimeClient(): RealtimeClient {
  return (cachedClient ??= createRealtimeClient({
    url: process.env.NEXT_PUBLIC_NEON_REALTIME_URL!,
  }));
}

export async function fetchSuperAdminSealedBundle(): Promise<SuperAdminSealedBundle> {
  const res = await fetch("/api/superadmin/live", { method: "POST" });
  if (!res.ok) throw new Error(`superadmin live ${res.status}`);
  return (await res.json()) as SuperAdminSealedBundle;
}

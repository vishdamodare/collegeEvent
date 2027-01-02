"use client";

import { useSyncExternalStore } from "react";
import { NEW_YEAR_THEME_ENABLED, NEW_YEAR_UNLOCK_AT_MS, isNewYearUnlocked } from "@/lib/seasonal-theme";

export interface NewYearState {
  /** True once 2027-01-01 00:00:00 IST is reached (or ?preview=2027 / completed demo) */
  unlocked: boolean;
  /** Formatted HH:MM:SS countdown while waiting for midnight, null once unlocked or before mount */
  countdown: string | null;
}

const SERVER_SNAPSHOT: NewYearState = { unlocked: isNewYearUnlocked(), countdown: null };

function formatRemaining(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

type Listener = () => void;
const listeners = new Set<Listener>();
let currentSnapshot: NewYearState = SERVER_SNAPSHOT;
let sharedInterval: ReturnType<typeof setInterval> | null = null;
let demoTargetMs: number | null = null;
let lastSearch = "";

function startIntervalIfNeeded() {
  if (sharedInterval) return;
  sharedInterval = setInterval(() => {
    computeAndBroadcast(true);
    if (currentSnapshot.unlocked && sharedInterval) {
      clearInterval(sharedInterval);
      sharedInterval = null;
    }
  }, 200);
}

function computeAndBroadcast(allowCelebration: boolean) {
  if (!NEW_YEAR_THEME_ENABLED || typeof window === "undefined") return;

  const search = window.location.search;
  if (search !== lastSearch) {
    lastSearch = search;
    if (search.includes("demo=5s")) {
      demoTargetMs = Date.now() + 5200;
    }
  }

  const isPreview = search.includes("preview=2027");
  const targetMs = demoTargetMs ?? NEW_YEAR_UNLOCK_AT_MS;
  const now = Date.now();
  const isNowUnlocked = isPreview || now >= targetMs;

  const next: NewYearState = isNowUnlocked
    ? { unlocked: true, countdown: null }
    : { unlocked: false, countdown: formatRemaining(targetMs - now) };

  const palette = isNowUnlocked ? "new-year" : "christmas";
  if (document.documentElement.getAttribute("data-palette") !== palette) {
    document.documentElement.setAttribute("data-palette", palette);
  }

  const changed =
    currentSnapshot.unlocked !== next.unlocked ||
    currentSnapshot.countdown !== next.countdown;

  if (changed) {
    const justUnlocked = !currentSnapshot.unlocked && next.unlocked;
    currentSnapshot = next;
    listeners.forEach((fn) => fn());
    if (justUnlocked && allowCelebration) {
      window.dispatchEvent(new Event("collegeevent:fireworks"));
    }
  }
}

/** Starts a 5-second live transition demo from current UI to New Year 2027 UI. */
export function triggerFiveSecondDemo() {
  if (typeof window === "undefined") return;
  demoTargetMs = Date.now() + 5200;
  currentSnapshot = { unlocked: false, countdown: "00:00:05" };
  document.documentElement.setAttribute("data-palette", "christmas");
  listeners.forEach((fn) => fn());
  startIntervalIfNeeded();
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  queueMicrotask(() => computeAndBroadcast(false));
  startIntervalIfNeeded();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && sharedInterval) {
      clearInterval(sharedInterval);
      sharedInterval = null;
    }
  };
}

function getSnapshot(): NewYearState {
  return currentSnapshot;
}

function getServerSnapshot(): NewYearState {
  return SERVER_SNAPSHOT;
}

/**
 * Shared client hook for the live 2027 midnight countdown & automatic UI switch.
 * Every component on the page switches atomically on the exact same tick.
 */
export function useNewYearState(): NewYearState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

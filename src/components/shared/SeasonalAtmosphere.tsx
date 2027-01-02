"use client";

import dynamic from "next/dynamic";
import { useNewYearState } from "@/lib/use-new-year-state";

const ChristmasAtmosphere = dynamic(
  () => import("@/components/shared/ChristmasAtmosphere").then((m) => m.ChristmasAtmosphere),
  { ssr: false },
);
const NewYearAtmosphere = dynamic(
  () => import("@/components/shared/NewYearAtmosphere").then((m) => m.NewYearAtmosphere),
  { ssr: false },
);

/**
 * Renders the current seasonal atmosphere lazily after hydration so decorative canvas/particles
 * never block initial FCP/LCP or main-thread hydration.
 */
export function SeasonalAtmosphere() {
  const { unlocked } = useNewYearState();
  return unlocked ? <NewYearAtmosphere /> : <ChristmasAtmosphere />;
}

"use client";

import { useNewYearState } from "@/lib/use-new-year-state";
import { ChristmasAtmosphere } from "@/components/shared/ChristmasAtmosphere";
import { NewYearAtmosphere } from "@/components/shared/NewYearAtmosphere";

/**
 * Renders the current seasonal atmosphere before midnight IST,
 * and seamlessly switches to New Year 2027 fireworks at 00:00:00 IST.
 */
export function SeasonalAtmosphere() {
  const { unlocked } = useNewYearState();
  return unlocked ? <NewYearAtmosphere /> : <ChristmasAtmosphere />;
}

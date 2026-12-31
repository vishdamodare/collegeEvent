/**
 * Seasonal theme schedule & master switches.
 * - Before 2027-01-01 00:00:00 IST: renders the current live UI + countdown.
 * - At/after 2027-01-01 00:00:00 IST (or with ?preview=2027): automatically activates New Year 2027 UI.
 */
export const CHRISTMAS_THEME_ENABLED = true;
export const NEW_YEAR_THEME_ENABLED = true;

/** 2027-01-01T00:00:00+05:30 in UTC epoch milliseconds */
export const NEW_YEAR_UNLOCK_AT_MS = 1798741800000;

export function isNewYearUnlocked(nowMs = Date.now()): boolean {
  return NEW_YEAR_THEME_ENABLED && nowMs >= NEW_YEAR_UNLOCK_AT_MS;
}

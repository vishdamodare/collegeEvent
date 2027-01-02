/**
 * Deterministic India Standard Time (Asia/Kolkata) date/time formatters.
 * Prevents React hydration mismatches (#418) between UTC servers (Vercel) and IST clients.
 */

const TZ = "Asia/Kolkata";

export function formatIST(
  input: Date | string | number,
  options: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: TZ,
    ...options,
  }).format(new Date(input));
}

export function formatEventDateFull(input: Date | string | number): string {
  return formatIST(input, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatEventTime(input: Date | string | number): string {
  return formatIST(input, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatEventDateShort(input: Date | string | number): string {
  return formatIST(input, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatEventDateLong(input: Date | string | number): string {
  return formatIST(input, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatEventDayTime(input: Date | string | number): string {
  const datePart = formatIST(input, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const timePart = formatEventTime(input);
  return `${datePart} · ${timePart}`;
}

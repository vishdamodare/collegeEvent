export interface ParsedPrize {
  title: string;
  cashPrize?: number;
  goodies?: string;
  description?: string;
}

const PRIZE_HEADING_RE =
  /^(?:#{1,4}\s*)?(?:cash\s+prizes?(?:\s*(?:&|and)\s*rewards?)?|total\s+prize\s+pool|prizes?\s*(?:&|and)\s*rewards?|prize\s+pool|prizes|rewards)\b(?:\s*[:\-–—(].*)?$/i;

const ANY_SECTION_HEADING_RE =
  /^(?:#{1,4}\s+.+|[A-Z][A-Za-z0-9\s&/’'-]{2,50}:?)$/;

const BULLET_PREFIX_RE = /^(?:[•\-*▪▸●◦]|\d+[.)])\s*/;

function parseRupeeAmount(text: string): number | undefined {
  const m = text.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)/i);
  if (!m) return undefined;
  const n = Number(m[1].replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 ? Math.round(n) : undefined;
}

function parsePrizeLine(rawLine: string): ParsedPrize | null {
  const line = rawLine.replace(BULLET_PREFIX_RE, "").trim();
  if (!line) return null;

  // e.g. "Winner: ₹6,000 + Goodies" or "First Prize: ₹11,000"
  const colonIdx = line.indexOf(":");
  if (colonIdx > 0 && colonIdx < 48) {
    const title = line.slice(0, colonIdx).trim();
    const rest = line.slice(colonIdx + 1).trim();
    const cashPrize = parseRupeeAmount(rest);
    const cleanedRest = rest
      .replace(/(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d+)?/gi, "")
      .replace(/^\s*[+\-–—|•·]\s*/, "")
      .trim();
    return {
      title,
      ...(cashPrize ? { cashPrize } : {}),
      ...(cleanedRest ? { goodies: cleanedRest } : {}),
    };
  }

  // e.g. "Winner - ₹6,000"
  const dashMatch = line.match(/^([^–—-]+?)\s+[–—-]\s+(.+)$/);
  if (dashMatch && parseRupeeAmount(dashMatch[2])) {
    const title = dashMatch[1].trim();
    const rest = dashMatch[2].trim();
    const cashPrize = parseRupeeAmount(rest);
    const cleanedRest = rest
      .replace(/(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d+)?/gi, "")
      .replace(/^\s*[+\-–—|•·]\s*/, "")
      .trim();
    return {
      title,
      ...(cashPrize ? { cashPrize } : {}),
      ...(cleanedRest ? { goodies: cleanedRest } : {}),
    };
  }

  return null;
}

/**
 * Extract structured prize cards from an organizer's free-text event description
 * when a "Prizes" / "Cash Prizes & Rewards" / "Total Prize Pool" block is present,
 * and return the description with that raw bullet block cleanly removed.
 */
export function extractPrizesFromDescription(description: string): {
  prizes: ParsedPrize[];
  cleanedDescription: string;
  bonusNote?: string;
} {
  if (!description) return { prizes: [], cleanedDescription: "" };

  const lines = description.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "").split(/\r?\n/);
  let startIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (PRIZE_HEADING_RE.test(trimmed)) {
      startIdx = i;
      break;
    }
  }

  if (startIdx === -1) {
    return { prizes: [], cleanedDescription: description };
  }

  const prizes: ParsedPrize[] = [];
  const bonusNotes: string[] = [];
  let endIdx = startIdx + 1;

  for (let i = startIdx + 1; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      // Allow a single blank line only if followed by a bullet item, otherwise end block
      const nextTrimmed = lines[i + 1]?.trim() ?? "";
      if (BULLET_PREFIX_RE.test(nextTrimmed)) {
        endIdx = i + 1;
        continue;
      }
      endIdx = i;
      break;
    }

    if (BULLET_PREFIX_RE.test(trimmed)) {
      const parsed = parsePrizeLine(trimmed);
      if (parsed) {
        prizes.push(parsed);
      } else {
        bonusNotes.push(trimmed.replace(BULLET_PREFIX_RE, "").trim());
      }
      endIdx = i + 1;
      continue;
    }

    if (ANY_SECTION_HEADING_RE.test(trimmed) || trimmed.length > 0) {
      endIdx = i;
      break;
    }
  }

  if (prizes.length === 0) {
    return { prizes: [], cleanedDescription: description };
  }

  const before = lines.slice(0, startIdx);
  const after = lines.slice(endIdx);
  const cleanedDescription = [...before, ...after]
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return {
    prizes,
    cleanedDescription,
    bonusNote: bonusNotes.length > 0 ? bonusNotes.join(" · ") : undefined,
  };
}

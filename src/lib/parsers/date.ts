/**
 * Lightweight Indonesian date parser for chat input.
 * Everything is interpreted in WIB (Asia/Jakarta).
 */

import { addWibDays, fromWib, wibParts } from "@/lib/utils/datetime";

export interface ParsedDate {
  date: Date;
  /** Words consumed by the date expression (to strip from the description). */
  matched: string | null;
}

const MONTHS: Record<string, number> = {
  jan: 0,
  januari: 0,
  feb: 1,
  februari: 1,
  peb: 1,
  mar: 2,
  maret: 2,
  apr: 3,
  april: 3,
  mei: 4,
  may: 4,
  jun: 5,
  juni: 5,
  jul: 6,
  juli: 6,
  agu: 7,
  agt: 7,
  agustus: 7,
  aug: 7,
  sep: 8,
  sept: 8,
  september: 8,
  okt: 9,
  oktober: 9,
  oct: 9,
  nov: 10,
  november: 10,
  des: 11,
  desember: 11,
  dec: 11,
};

const MONTH_NAMES = Object.keys(MONTHS).join("|");

function atCurrentTime(now: Date, year: number, month: number, day: number): Date {
  const p = wibParts(now);
  return fromWib({ year, month, day, hour: p.hour, minute: p.minute });
}

export function parseOccurredAt(text: string, now: Date = new Date()): ParsedDate {
  const lower = text.toLowerCase();

  const relative = lower.match(
    /\b(kemarin lusa|lusa|kemarin|kemaren|tadi|barusan|hari ini|td)\b/,
  );
  if (relative) {
    const word = relative[1];
    let date = now;
    if (word === "kemarin" || word === "kemaren") date = addWibDays(now, -1);
    else if (word === "lusa") date = addWibDays(now, 2);
    else if (word === "kemarin lusa") date = addWibDays(now, -2);
    else if (word === "tadi" || word === "barusan" || word === "td") {
      date = new Date(now.getTime() - 30 * 60_000);
    }
    return { date, matched: relative[0] };
  }

  // "tanggal 5" / "tgl 5"
  const dayOnly = lower.match(/\b(?:tanggal|tgl)\.?\s+(\d{1,2})\b/);
  if (dayOnly) {
    const day = Number(dayOnly[1]);
    if (day >= 1 && day <= 31) {
      const p = wibParts(now);
      const isFuture = day > p.day;
      let date = atCurrentTime(now, p.year, isFuture ? p.month - 1 : p.month, day);
      // Guard against invalid dates like 31 Feb -> Date rolls over; accept the roll.
      if (date.getTime() > now.getTime()) date = new Date(now.getTime());
      return { date, matched: dayOnly[0] };
    }
  }

  // "5 des" / "5 desember"
  const dayMonth = lower.match(
    new RegExp(`\\b(\\d{1,2})\\s+(${MONTH_NAMES})\\b(?:\\s+(\\d{4}))?`),
  );
  if (dayMonth) {
    const day = Number(dayMonth[1]);
    const month = MONTHS[dayMonth[2]];
    const p = wibParts(now);
    let year = dayMonth[3] ? Number(dayMonth[3]) : p.year;
    let date = atCurrentTime(now, year, month, day);
    if (!dayMonth[3] && date.getTime() > now.getTime()) {
      year -= 1;
      date = atCurrentTime(now, year, month, day);
    }
    return { date, matched: dayMonth[0] };
  }

  // "05/12" or "5-12-2026"
  const numeric = lower.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/);
  if (numeric) {
    const day = Number(numeric[1]);
    const month = Number(numeric[2]) - 1;
    const p = wibParts(now);
    let year = numeric[3] ? Number(numeric[3]) : p.year;
    if (numeric[3] && numeric[3].length === 2) year += 2000;
    if (day >= 1 && day <= 31 && month >= 0 && month <= 11) {
      let date = atCurrentTime(now, year, month, day);
      if (!numeric[3] && date.getTime() > now.getTime()) {
        date = atCurrentTime(now, year - 1, month, day);
      }
      return { date, matched: numeric[0] };
    }
  }

  return { date: now, matched: null };
}

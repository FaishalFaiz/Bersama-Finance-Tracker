/**
 * Indonesian nominal parser.
 *
 * Understands the ways people actually type amounts in chat:
 *   25rb  25 ribu  25k  2jt  1,5jt  1.5 jt  50.000  Rp 25.000  1250000
 */

export interface AmountMatch {
  /** Integer rupiah. */
  amount: number;
  /** The exact substring that matched. */
  raw: string;
  start: number;
  end: number;
  hasUnit: boolean;
}

const UNIT_LABEL: Record<string, string> = {
  jt: "jt",
  jta: "jt",
  juta: "jt",
  rb: "rb",
  ribu: "rb",
  ribuan: "rb",
  k: "rb",
  m: "M",
  miliar: "M",
  milyar: "M",
};

const UNIT_MULTIPLIER: Record<string, number> = {
  jt: 1_000_000,
  jta: 1_000_000,
  juta: 1_000_000,
  rb: 1_000,
  ribu: 1_000,
  ribuan: 1_000,
  k: 1_000,
  m: 1_000_000_000,
  miliar: 1_000_000_000,
  milyar: 1_000_000_000,
};

/** Rupiah amounts larger than this are almost certainly a typo. */
const MAX_AMOUNT = 1_000_000_000_000; // 1 triliun

function normalizeNumber(rawNumber: string, hasUnit: boolean): number | null {
  const hasDot = rawNumber.includes(".");
  const hasComma = rawNumber.includes(",");
  let normalized = rawNumber;

  if (hasDot && hasComma) {
    const decimalSeparator =
      rawNumber.lastIndexOf(",") > rawNumber.lastIndexOf(".") ? "," : ".";
    const thousandSeparator = decimalSeparator === "," ? "." : ",";
    normalized = rawNumber
      .split(thousandSeparator)
      .join("")
      .replace(decimalSeparator, ".");
  } else if (hasComma) {
    const parts = rawNumber.split(",");
    const last = parts[parts.length - 1];
    if (parts.length > 2) {
      normalized = parts.join("");
    } else if (last.length === 3 && !hasUnit) {
      normalized = parts.join("");
    } else {
      normalized = rawNumber.replace(",", ".");
    }
  } else if (hasDot) {
    const parts = rawNumber.split(".");
    const last = parts[parts.length - 1];
    if (parts.length > 2) {
      normalized = parts.join("");
    } else if (last.length === 3 && !hasUnit) {
      normalized = parts.join("");
    }
  }

  const value = Number(normalized);
  if (!Number.isFinite(value)) return null;
  return value;
}

/**
 * Extract the most likely transaction amount from free text.
 * Unit-suffixed amounts win over bare numbers, then the largest candidate.
 */
export function findAmount(text: string): AmountMatch | null {
  const pattern =
    /(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(juta|jt|jta|ribuan|ribu|rb|miliar|milyar|k|m)?(?![\w])/gi;

  const matches: AmountMatch[] = [];

  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    const raw = match[0];
    const unit = match[2]?.toLowerCase();
    const hasUnit = Boolean(unit);
    const base = normalizeNumber(match[1], hasUnit);
    if (base === null) continue;

    const amount = Math.round(base * (unit ? (UNIT_MULTIPLIER[unit] ?? 1) : 1));
    if (amount < 1 || amount > MAX_AMOUNT) continue;

    // Don't treat dates/times ("tanggal 5", "jam 10") as money.
    const prefix = text.slice(Math.max(0, start - 14), start).toLowerCase();
    if (/(tanggal|tgl|jam|pukul|hari ke-?)\s*$/.test(prefix)) continue;
    // Bare small numbers are usually quantities, not rupiah.
    if (!hasUnit && amount < 100) continue;

    matches.push({ amount, raw, start, end: start + raw.length, hasUnit });
  }

  if (matches.length === 0) return null;

  const withUnit = matches.filter((match) => match.hasUnit);
  const pool = withUnit.length > 0 ? withUnit : matches;
  return pool.reduce((best, current) => (current.amount > best.amount ? current : best));
}

/** Remove the amount plus leftover currency/filler punctuation from text. */
export function stripAmount(text: string, match: AmountMatch): string {
  const withoutAmount = `${text.slice(0, match.start)} ${text.slice(match.end)}`;
  return withoutAmount
    .replace(/\brp\.?\b/gi, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s.,:;\-–—]+|[\s.,:;\-–—]+$/g, "")
    .trim();
}

/** Human label for a parsed amount, e.g. "Rp 25.000". */
export function describeAmount(amount: number): string {
  return `Rp ${new Intl.NumberFormat("id-ID").format(Math.round(amount))}`;
}

/** Normalize a unit suffix for display; returns null when not a known unit. */
export function unitLabel(unit?: string | null): string | null {
  if (!unit) return null;
  return UNIT_LABEL[unit.toLowerCase()] ?? null;
}

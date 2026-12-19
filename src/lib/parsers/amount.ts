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

const SPOKEN_UNIT: Record<string, number> = {
  satu: 1,
  dua: 2,
  tiga: 3,
  empat: 4,
  lima: 5,
  enam: 6,
  tujuh: 7,
  delapan: 8,
  sembilan: 9,
};

const SPOKEN_DIGIT: Record<string, number> = { nol: 0, ...SPOKEN_UNIT };

const SPOKEN_SCALE: Record<string, number> = {
  ribu: 1_000,
  juta: 1_000_000,
  miliar: 1_000_000_000,
  milyar: 1_000_000_000,
};

const SPOKEN_FUSED_SCALE: Record<string, number> = {
  seribu: 1_000,
  sejuta: 1_000_000,
  semiliar: 1_000_000_000,
  semilyar: 1_000_000_000,
};

const SPOKEN_VOCAB = new Set([
  ...Object.keys(SPOKEN_UNIT),
  ...Object.keys(SPOKEN_SCALE),
  ...Object.keys(SPOKEN_FUSED_SCALE),
  "nol",
  "sepuluh",
  "sebelas",
  "belas",
  "puluh",
  "ratus",
  "seratus",
  "setengah",
  "koma",
  "rupiah",
]);

interface SpokenGroup {
  value: number;
  next: number;
}

/** Parse one small number group: "dua ratus lima puluh", "satu setengah", "2,5" words. */
function parseSpokenGroup(words: string[], start: number): SpokenGroup | null {
  let i = start;
  let value = 0;
  let consumed = false;

  if (words[i] === "setengah") {
    value = 0.5;
    i += 1;
    consumed = true;
  } else {
    if (words[i] === "seratus") {
      value = 100;
      i += 1;
      consumed = true;
    } else if (SPOKEN_UNIT[words[i]] !== undefined && words[i + 1] === "ratus") {
      value = SPOKEN_UNIT[words[i]] * 100;
      i += 2;
      consumed = true;
    }

    if (words[i] === "sepuluh") {
      value += 10;
      i += 1;
      consumed = true;
    } else if (words[i] === "sebelas") {
      value += 11;
      i += 1;
      consumed = true;
    } else if (SPOKEN_UNIT[words[i]] !== undefined && words[i + 1] === "belas") {
      value += SPOKEN_UNIT[words[i]] + 10;
      i += 2;
      consumed = true;
    } else if (SPOKEN_UNIT[words[i]] !== undefined && words[i + 1] === "puluh") {
      value += SPOKEN_UNIT[words[i]] * 10;
      i += 2;
      consumed = true;
    }

    if (SPOKEN_UNIT[words[i]] !== undefined) {
      value += SPOKEN_UNIT[words[i]];
      i += 1;
      consumed = true;
    }

    // "satu setengah juta" → 1.5 juta.
    if (consumed && words[i] === "setengah") {
      value += 0.5;
      i += 1;
    }
  }

  if (!consumed) return null;

  // "dua koma lima juta" → 2.5 juta.
  if (words[i] === "koma") {
    let j = i + 1;
    let digits = "";
    while (SPOKEN_DIGIT[words[j]] !== undefined) {
      digits += String(SPOKEN_DIGIT[words[j]]);
      j += 1;
    }
    if (!digits) return null;
    value += Number(`0.${digits}`);
    i = j;
  }

  return { value, next: i };
}

/** Parse a spoken nominal such as "dua puluh lima ribu" or "satu setengah juta". */
function parseSpokenWords(words: string[]): number | null {
  const trimmed = words.at(-1) === "rupiah" ? words.slice(0, -1) : words;
  if (trimmed.length === 0) return null;

  let i = 0;
  let total = 0;
  let sawScale = false;

  while (i < trimmed.length) {
    const fused = SPOKEN_FUSED_SCALE[trimmed[i]];
    if (fused !== undefined) {
      total += fused;
      sawScale = true;
      i += 1;
      if (trimmed[i] === "setengah") {
        total += 0.5 * fused;
        i += 1;
      }
      continue;
    }

    const group = parseSpokenGroup(trimmed, i);
    if (!group) return null;

    const scale = SPOKEN_SCALE[trimmed[group.next]];
    if (scale === undefined) return null;

    total += group.value * scale;
    sawScale = true;
    i = group.next + 1;

    // "dua juta setengah" → 2.5 juta.
    if (trimmed[i] === "setengah") {
      total += 0.5 * scale;
      i += 1;
    }
  }

  if (!sawScale) return null;
  return total;
}

/** Find rupiah amounts written as Indonesian number words. */
function findSpokenAmounts(text: string): AmountMatch[] {
  const matches: AmountMatch[] = [];
  let run: { word: string; start: number; end: number }[] = [];

  const flush = () => {
    if (run.length === 0) return;
    const words = run.map((token) => token.word);
    const parsed = parseSpokenWords(words);
    if (parsed !== null) {
      const amount = Math.round(parsed);
      if (amount >= 1 && amount <= MAX_AMOUNT) {
        const start = run[0].start;
        const end = run[run.length - 1].end;
        // Don't treat dates/times ("tanggal dua puluh lima", "jam lima") as money.
        const prefix = text.slice(Math.max(0, start - 14), start).toLowerCase();
        if (!/(tanggal|tgl|jam|pukul|hari ke-?)\s*$/.test(prefix)) {
          matches.push({
            amount,
            raw: text.slice(start, end),
            start,
            end,
            hasUnit: true,
          });
        }
      }
    }
    run = [];
  };

  let previousEnd: number | null = null;
  for (const match of text.matchAll(/[\p{L}]+/gu)) {
    const word = match[0].toLowerCase();
    const start = match.index ?? 0;
    const end = start + match[0].length;

    if (!SPOKEN_VOCAB.has(word)) {
      flush();
      previousEnd = end;
      continue;
    }

    // Punctuation between tokens breaks the sequence; only whitespace joins.
    if (previousEnd !== null && !/^\s+$/.test(text.slice(previousEnd, start))) {
      flush();
    }
    run.push({ word, start, end });
    previousEnd = end;
  }
  flush();

  return matches;
}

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

  const matches: AmountMatch[] = findSpokenAmounts(text);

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

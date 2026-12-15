/**
 * Splits one chat message that mentions several transactions, e.g.
 *
 *   "gajian 5 juta, dibeliin tas 2,5 juta"
 *   "makan 35rb dan parkir 5rb"
 *   "1. gaji 8jt\n2. bensin 100rb"
 *
 * Each chunk is parsed independently so a message can be recorded as multiple
 * transactions instead of only the biggest nominal.
 */

import { findAmount } from "@/lib/parsers/amount";
import {
  parseTransactionText,
  type ParsedTransaction,
} from "@/lib/parsers/transaction";

/** Upper bound per message so a pasted list cannot spam the ledger. */
export const MAX_BATCH_ITEMS = 6;

export interface ParsedSegment {
  /** Text of this line item (used for the raw_input/description). */
  text: string;
  parsed: ParsedTransaction;
}

/** Comma only splits when it is not a decimal/thousand separator ("2,5jt"). */
const SPLIT_PATTERN =
  /\r?\n|;|\s+(?:dan|lalu|terus|kemudian|trus|selanjutnya|serta|plus)\s+|\s+\+\s+|,(?!\s*\d)/i;

/** Chunks that describe a discount, not a separate transaction. */
const NOTE_ONLY_PREFIX =
  /^(diskon|potongan|kembalian|kembali|uang kembali|cashback|discount|promo gratis|gratis)\b/i;

/** "1. gaji 8jt" / "- bensin 100rb" → strip the leading list marker. */
function stripListMarker(value: string): string {
  return value.replace(/^(?:\d{1,2}[.)]\s*|[-–—*•]\s*)/, "").trim();
}

function splitChunks(text: string): string[] {
  return text
    .split(SPLIT_PATTERN)
    .map((chunk) => stripListMarker(chunk.trim()))
    .filter(Boolean);
}

/**
 * Returns every parsed transaction when the message clearly contains two or
 * more of them, otherwise an empty array so the caller can keep the simpler
 * single-transaction path.
 */
export function parseTransactionSegments(
  text: string,
  now: Date = new Date(),
): ParsedSegment[] {
  const chunks = splitChunks(text);
  if (chunks.length < 2) return [];

  // Chunks without a nominal ("makan siang" ...) carry context, so keep them
  // attached to a neighbour instead of becoming their own transaction.
  const merged: string[] = [];
  let carry = "";

  for (const chunk of chunks) {
    if (!findAmount(chunk)) {
      if (merged.length > 0) {
        merged[merged.length - 1] = `${merged[merged.length - 1]} ${chunk}`;
      } else {
        carry = carry ? `${carry} ${chunk}` : chunk;
      }
      continue;
    }

    merged.push(carry ? `${carry} ${chunk}` : chunk);
    carry = "";
  }

  const items: ParsedSegment[] = [];
  for (const chunk of merged) {
    if (NOTE_ONLY_PREFIX.test(chunk)) continue;
    const parsed = parseTransactionText(chunk, now);
    if (!parsed) continue;
    items.push({ text: chunk.trim().slice(0, 280), parsed });
    if (items.length > MAX_BATCH_ITEMS) break;
  }

  return items.length >= 2 ? items : [];
}

/**
 * Heuristic text parser: turns "makan siang 35rb kemarin" into a transaction
 * draft. AI then refines the category; these rules stay as the fallback and
 * as the fast path when the AI quota is exhausted.
 */

import type { TransactionType } from "@/types/database";
import { findAmount, stripAmount, type AmountMatch } from "@/lib/parsers/amount";
import { parseOccurredAt } from "@/lib/parsers/date";

export interface ParsedTransaction {
  type: TransactionType;
  /** 1 when the text explicitly says income/expense, 0 when guessed. */
  typeConfidence: number;
  amount: number;
  amountMatch: AmountMatch;
  merchant: string | null;
  description: string;
  occurredAt: Date;
  /** Heuristic category name, if a keyword matched. */
  categoryHint: string | null;
}

const INCOME_PATTERNS: Array<[RegExp, number]> = [
  [/\b(gaji\w*|salary|payroll|thr|tunjangan|honor\w*)\b/i, 1],
  [
    /\b(bonus|insentif|komisi|dividen|bunga|cashback|refund|reimbursement|reimburse)\b/i,
    1,
  ],
  [
    /\b(pemasukan|pendapatan|income|uang masuk|transfer masuk|dapat uang|menang|jual)\b/i,
    1,
  ],
  [/\b(terima|menerima|dibayar|dapat)\b/i, 0.6],
];

const EXPENSE_PATTERNS: Array<[RegExp, number]> = [
  [
    /\b(pengeluaran|belanja|beli|dibeli\w*|dibelanjakan|beliin|bayar|bayarin|jajan|keluar|habit|tagihan|utang|cicil)\b/i,
    0.8,
  ],
  [/\b(habis|pakai|keluar)\b/i, 0.4],
];

/** Keyword → default category name. First hit wins (order matters). */
const CATEGORY_RULES: Array<{ category: string; words: RegExp }> = [
  {
    category: "Makanan & Minuman",
    words:
      /\b(makan|minum|kopi|teh|nasi|ayam|bakso|mie|mi|soto|sate|martabak|roti|kue|snack|jajan|cafe|kafe|resto|restoran|warung|warteg|gofood|grabfood|shopeefood|kantin|sarapan|malam|siang|pagi|es|boba|susu|sayur|buah|telur|daging|ikan|nugget|pizza|burger|donat|biskuit|air mineral|galon)\b/i,
  },
  {
    category: "Transportasi",
    words:
      /\b(bensin|pertalite|pertamax|solar|bbm|grab|gojek|goride|gocar|ojek|taxi|taksi|parkir|tol|kereta|krl|mrt|lrt|bus|angkot|transjakarta|tiket|pesawat|travel|ongkir|ongkos|transport|isi bensin)\b/i,
  },
  {
    category: "Tagihan",
    words:
      /\b(listrik|pln|pdam|internet|wifi|indihome|pulsa|paket data|kuota|telkomsel|xl|indosat|tri|smartfren|kos|kost|sewa|kontrakan|apartemen|cicilan|kredit|bpjs|asuransi|iuran|pajak|tagihan)\b/i,
  },
  {
    category: "Hiburan",
    words:
      /\b(nonton|bioskop|cinema|film|netflix|spotify|viu|disney|game|gameonline|konser|liburan|wisata|hotel|villa|rekreasi|karaoke|topup|top up|steam|playstation|ps)\b/i,
  },
  {
    category: "Kesehatan",
    words:
      /\b(obat|dokter|rumah sakit|rs|klinik|apotek|apotik|vitamin|suplemen|gym|fitness|masker|tes darah|vaksin|dentist|gigi|periksa)\b/i,
  },
  {
    category: "Belanja",
    words:
      /\b(belanja|beli|dibeli\w*|beliin|shopee|tokopedia|lazada|tiktok shop|indomaret|alfamart|supermarket|minimarket|hypermart|mall|baju|celana|sepatu|tas|elektronik|hp|handphone|laptop|aksesoris|perabot|skincare|kosmetik|sabun|sampo|odol|tisu)\b/i,
  },
  {
    category: "Gaji Bulanan",
    words: /\b(gaji|salary|payroll|gajian)\b/i,
  },
  {
    category: "Bonus",
    words: /\b(bonus|thr|insentif|komisi|reward|hadiah)\b/i,
  },
  {
    category: "Investasi",
    words:
      /\b(investasi|saham|reksadana|reksa dana|deposito|emas|bibit|ajaib|fund|dividen|bunga|obligasi|kripto|crypto|bitcoin)\b/i,
  },
];

const FILLER_WORDS =
  /\b(untuk|buat|di|ke|dari|yang|udah|sudah|habis|sebesar|seharga|senilai|total|nominal|harga|sekarang|dong|ya|nih|sih|deh|aja|saja)\b/gi;

export function detectType(text: string): { type: TransactionType; confidence: number } {
  let income = 0;
  let expense = 0;

  for (const [pattern, weight] of INCOME_PATTERNS) {
    if (pattern.test(text)) income = Math.max(income, weight);
  }
  for (const [pattern, weight] of EXPENSE_PATTERNS) {
    if (pattern.test(text)) expense = Math.max(expense, weight);
  }

  if (income === 0 && expense === 0) return { type: "expense", confidence: 0 };
  return income >= expense
    ? { type: "income", confidence: income }
    : { type: "expense", confidence: expense };
}

export function guessCategory(text: string, type: TransactionType): string | null {
  for (const rule of CATEGORY_RULES) {
    if (!rule.words.test(text)) continue;
    // Income keywords must not land on an expense category and vice versa.
    const isIncomeCategory = /^(Gaji Bulanan|Bonus|Investasi)$/.test(rule.category);
    if (type === "income" && isIncomeCategory) return rule.category;
    if (type === "expense" && !isIncomeCategory) return rule.category;
  }
  return null;
}

export function cleanMerchant(
  text: string,
  amountMatch: AmountMatch,
  dateMatch: string | null,
) {
  let cleaned = stripAmount(text, amountMatch);
  if (dateMatch) {
    const escaped = dateMatch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    cleaned = cleaned.replace(new RegExp(`\\b${escaped}\\b`, "gi"), " ");
  }
  cleaned = cleaned
    .replace(FILLER_WORDS, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s.,:;\-–—]+|[\s.,:;\-–—]+$/g, "")
    .trim();

  if (!cleaned) return null;
  const words = cleaned.split(" ").slice(0, 8).join(" ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function parseTransactionText(
  text: string,
  now: Date = new Date(),
): ParsedTransaction | null {
  const amountMatch = findAmount(text);
  if (!amountMatch) return null;

  const { type, confidence } = detectType(text);
  const occurred = parseOccurredAt(text, now);
  const merchant = cleanMerchant(text, amountMatch, occurred.matched);
  const categoryHint = guessCategory(text, type);

  return {
    type,
    typeConfidence: confidence,
    amount: amountMatch.amount,
    amountMatch,
    merchant,
    description: text.trim().slice(0, 280),
    occurredAt: occurred.date,
    categoryHint,
  };
}

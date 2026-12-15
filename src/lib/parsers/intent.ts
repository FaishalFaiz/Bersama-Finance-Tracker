/**
 * Decide whether a chat message is a finance *question* (answer with data)
 * or a transaction *entry* (parse + save).
 *
 * "kopi 25rb"               → transaction
 * "laporan bulan ini"      → question
 * "berapa pengeluaran saya" → question
 */

import { findAmount } from "@/lib/parsers/amount";

const QUESTION_WORDS =
  /\b(berapa|brapa|apakah|apa saja|apa aja|apa yang|gimana|bagaimana|kapan|yang mana|mana yang|paling|terbesar|terkecil|tertinggi|terendah|ringkas|ringkasan|rekap|recap|insight|analisa|analisis|saran|prediksi|tampilkan|tunjukkan|jelaskan|tolong (lihat|tampil|jelaskan)|bandingkan)\b/;

const FINANCE_TOPICS =
  /\b(laporan|ringkasan|rekap|saldo|sisa uang|anggaran|budget|budgeting|dompet|wallet|kategori|transaksi|riwayat|pengeluaran|pemasukan|belanja|keuangan|statistik|grafik|pola|total|bulan ini|bulan lalu|minggu ini|minggu lalu)\b/;

export function isFinanceQuestion(text: string): boolean {
  const value = text.toLowerCase().trim();
  if (!value) return false;

  // Report keywords are never transaction entries, even when a month number
  // ("laporan 2026-11") could look like a nominal.
  if (/\b(laporan|ringkasan|rekap|recap|insight|analisa|analisis|statistik|grafik)\b/.test(value)) {
    return true;
  }

  const hasAmount = findAmount(value) !== null;

  // "?" + finance topic is almost always a question.
  if (value.includes("?") && FINANCE_TOPICS.test(value)) return true;

  // Questions about totals/reports that carry no nominal are not transactions.
  if (QUESTION_WORDS.test(value)) return true;

  // Topic without any amount: "pengeluaran bulan ini", "dompet apa saja".
  if (!hasAmount && FINANCE_TOPICS.test(value)) return true;

  return false;
}

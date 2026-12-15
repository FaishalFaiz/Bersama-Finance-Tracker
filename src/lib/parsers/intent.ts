/**
 * Decide whether a chat message is a finance *question* (answer with data)
 * or a transaction *entry* (parse + save).
 *
 * "kopi 25rb"               → transaction
 * "laporan bulan ini"      → question
 * "berapa pengeluaran saya" → question
 * "buat anggaran makan 5jt" → manage (assistant writes to Supabase)
 */

import { findAmount } from "@/lib/parsers/amount";

const QUESTION_WORDS =
  /\b(berapa|brapa|apakah|apa saja|apa aja|apa yang|gimana|bagaimana|kapan|yang mana|mana yang|paling|terbesar|terkecil|tertinggi|terendah|ringkas|ringkasan|rekap|recap|insight|analisa|analisis|saran|prediksi|tampilkan|tunjukkan|jelaskan|tolong (lihat|tampil|jelaskan)|bandingkan)\b/;

const FINANCE_TOPICS =
  /\b(laporan|ringkasan|rekap|saldo|sisa uang|anggaran|budget|budgeting|dompet|wallet|kategori|transaksi|riwayat|pengeluaran|pemasukan|belanja|keuangan|statistik|grafik|pola|total|bulan ini|bulan lalu|minggu ini|minggu lalu)\b/;

/**
 * Verbs that ask the assistant to change data. They need a finance target to
 * count, so "tambah kopi 25rb" still stays a normal transaction.
 */
const MANAGE_VERBS =
  /\b(buat|bikin|tambah|tambahkan|tambahin|masuk(?:kan|in)|taruh|simpan|isi|set|setting|atur|ubah|ganti|edit|rename|hapus|hapuskan|buang|hilangkan|kurangi|naikkan|turunkan|reset|update|pindah(?:kan)?)\b/;

const MANAGE_TARGETS =
  /\b(dompet|wallet|anggaran|budget|budgeting|kategori|kategorinya|limit|batas)\b/;

/** "buat anggaran makan 5jt", "masukkan 2jt ke dompet Nikah", "hapus kategori Liburan". */
export function isManageIntent(text: string): boolean {
  const value = text.toLowerCase().trim();
  if (!value) return false;
  return MANAGE_VERBS.test(value) && MANAGE_TARGETS.test(value);
}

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

  // "buat anggaran makan 5jt" carries a nominal but changes settings, so it
  // must reach the assistant instead of being recorded as an expense.
  if (hasAmount && isManageIntent(value)) return true;

  // Topic without any amount: "pengeluaran bulan ini", "dompet apa saja".
  if (!hasAmount && FINANCE_TOPICS.test(value)) return true;

  return false;
}

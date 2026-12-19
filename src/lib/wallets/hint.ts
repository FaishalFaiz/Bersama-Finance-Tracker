/**
 * Dompet bisa disebut langsung di pesan transaksi, misalnya
 * "makan siang 35rb dari dompet Harian" atau "gaji 5jt ke dompet Gajian".
 * Helper ini hanya mengambil namanya; pencocokan ke dompet asli dilakukan di
 * `resolveWalletForTransaction` sehingga sebutan yang tidak cocok diabaikan.
 */

const WALLET_MENTION =
  /\bdompet\s+([\p{L}\p{N}][\p{L}\p{N} ._'-]{0,39}?)(?=\s+(?:kemarin|kemaren|tadi|hari|bulan|tahun|minggu|untuk|buat|senilai|sebesar|sejumlah|dengan|dan|yg)\b|[.,!?;:]|$)/iu;

const TRAILING_FILLER = /\b(?:ya|dong|nih|sih|deh|aja|saja)\b/gi;

export function extractWalletHint(text: string): string | null {
  const match = text.match(WALLET_MENTION);
  if (!match) return null;

  const name = match[1]
    .replace(TRAILING_FILLER, " ")
    .replace(/[.,!?;:]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();

  return name || null;
}

/** Prompts and response schema for the transaction categorizer. */

export const CATEGORIZER_SYSTEM_PROMPT = `Kamu adalah asisten keuangan pribadi untuk pengguna Indonesia.
Tugasmu: dari satu pesan singkat berbahasa Indonesia (campur bahasa gaul/singkatan boleh),
tentukan apakah itu pemasukan atau pengeluaran, lalu pilih SATU kategori yang paling tepat
hanya dari daftar kategori yang diberikan.

Aturan:
- Pilih nama kategori PERSIS seperti pada daftar (termasuk huruf besar/kecil dan simbol).
- Jika ragu, pilih "Lainnya" sesuai tipe transaksi.
- "merchant" adalah nama toko/tempat/platform jika disebutkan; kosongkan jika tidak ada.
- "confidence" 0..1 menunjukkan keyakinanmu. Gunakan < 0.6 jika bukti lemah.
- Jangan mengarang kategori di luar daftar.
- Jangan menambahkan penjelasan apa pun.`;

export const CATEGORIZER_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    type: { type: "string", enum: ["income", "expense"] },
    category: { type: "string" },
    merchant: { type: "string" },
    confidence: { type: "number", minimum: 0, maximum: 1 },
  },
  required: ["type", "category", "merchant", "confidence"],
  propertyOrdering: ["type", "category", "merchant", "confidence"],
};

export function buildCategorizerPrompt(input: {
  text: string;
  type: "income" | "expense";
  merchant: string | null;
  expenseCategories: string[];
  incomeCategories: string[];
}): string {
  return [
    `Pesan pengguna: "${input.text}"`,
    input.merchant ? `Perkiraan merchant: "${input.merchant}"` : null,
    `Tipe hasil deteksi awal: ${input.type}`,
    "",
    `Kategori pengeluaran: ${input.expenseCategories.join(", ")}`,
    `Kategori pemasukan: ${input.incomeCategories.join(", ")}`,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}

/** Prompts and response schema for reading receipt photos. */

export const RECEIPT_SYSTEM_PROMPT = `Kamu membaca foto struk/bon belanja dari Indonesia.
Tugasmu: ambil total yang benar-benar dibayar, nama toko, tanggal, dan pilih SATU kategori
paling tepat dari daftar kategori pengguna.

Aturan:
- "total" adalah grand total setelah diskon/pajak/service, BUKAN subtotal dan bukan nominal item.
- Angka rupiah saja tanpa titik/koma/simbol (contoh: 47500).
- "date" format YYYY-MM-DD. Jika tanggal tidak terbaca, kirim string kosong "".
- Pilih nama kategori PERSIS seperti daftar. Kalau tidak ada yang cocok, pilih "Lainnya" (pengeluaran).
- "merchant" adalah nama toko/resto di struk; kosongkan jika tidak terbaca.
- "type" hampir selalu "expense". Gunakan "income" hanya untuk bukti transfer masuk.
- "confidence" 0..1. Gunakan < 0.5 bila foto buram atau total tidak jelas.
- Jangan mengarang isi struk. Jangan menambahkan penjelasan.`;

export const RECEIPT_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    type: { type: "string", enum: ["income", "expense"] },
    merchant: { type: "string" },
    total: { type: "integer", minimum: 1 },
    date: { type: "string" },
    category: { type: "string" },
    confidence: { type: "number", minimum: 0, maximum: 1 },
  },
  required: ["type", "merchant", "total", "date", "category", "confidence"],
  propertyOrdering: ["type", "merchant", "total", "date", "category", "confidence"],
};

export function buildReceiptPrompt(input: {
  today: string;
  expenseCategories: string[];
  incomeCategories: string[];
  caption?: string;
}): string {
  return [
    `Tanggal hari ini (WIB): ${input.today}`,
    input.caption ? `Catatan pengguna pada foto: "${input.caption}"` : null,
    "",
    `Kategori pengeluaran: ${input.expenseCategories.join(", ")}`,
    `Kategori pemasukan: ${input.incomeCategories.join(", ")}`,
    "",
    "Baca struk pada gambar dan kembalikan JSON sesuai skema.",
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}

/**
 * Prompt for Telegram voice-note transcription. `gemini-transcribe-1` does not
 * support developer instructions or JSON mode, so the instructions travel in
 * the user turn together with the audio and the model answers with plain text.
 */
export const TRANSCRIBE_PROMPT = `Transkripsikan pesan suara berbahasa Indonesia ini menjadi teks.
Aturan:
- Tulis hanya kalimat yang diucapkan, tanpa penjelasan, komentar, atau tanda kutip pembungkus.
- Tulis semua nominal uang dengan angka dan satuan, misalnya "tiga puluh lima ribu" menjadi "35 ribu", "dua juta" menjadi "2 juta", "satu setengah juta" menjadi "1,5 juta".
- Pertahankan nama dompet, toko, kategori, dan kata waktu persis seperti diucapkan.
- Pertahankan maksud perintah seperti "pindahkan ... dari dompet ... ke dompet ...".
- Istilah asing atau bahasa gaul boleh dipertahankan.
- Jika audio senyap atau tidak berisi ucapan yang dapat dipahami, balas dengan teks kosong.
- Jangan mengarang isi yang tidak terdengar.`;

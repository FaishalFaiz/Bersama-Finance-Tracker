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

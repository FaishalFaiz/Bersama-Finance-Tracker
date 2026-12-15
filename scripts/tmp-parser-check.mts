import { parseTransactionSegments } from "@/lib/parsers/segments";
import { parseTransactionText } from "@/lib/parsers/transaction";
import { isFinanceQuestion, isManageIntent } from "@/lib/parsers/intent";

const batchCases = [
  "gajian baru dari pt 5 juta, dibeliin tas branded 2.5 juta",
  "makan 25rb dan parkir 5rb",
  "1. gaji 8jt\n2. bensin 100rb",
  "bayar listrik 300rb, air 100rb, internet 250rb",
  "kopi 25rb",
  "belanja 350rb indomaret, diskon 20rb",
  "beli 1,5jt laptop dan 200rb mouse",
  "makan siang 35rb kemarin dan kopi 25rb",
  "beli kado 150rb, nyumbang 100rb",
];

for (const text of batchCases) {
  const items = parseTransactionSegments(text);
  console.log(`\n> ${text.replace(/\n/g, " ⏎ ")}`);
  if (items.length === 0) {
    const single = parseTransactionText(text);
    console.log(`  single → ${single ? `${single.type} ${single.amount} (${single.categoryHint ?? "-"})` : "none"}`);
    continue;
  }
  for (const item of items) {
    console.log(
      `  ${item.parsed.type} ${item.parsed.amount} hint=${item.parsed.categoryHint ?? "-"} text="${item.text}"`,
    );
  }
}

const intentCases = [
  "gajian baru dari pt 5 juta, dibeliin tas branded 2.5 juta",
  "buat anggaran untuk makan 5 juta",
  "masukkan 2juta ke dompet Nikah",
  "hapus kategori Liburan",
  "ubah anggaran transportasi jadi 800rb",
  "tambah kopi 25rb",
  "kopi 25rb",
  "laporan bulan ini",
  "dompet apa saja",
  "buat dompet Nikah",
];

console.log("\n--- intent ---");
for (const text of intentCases) {
  console.log(
    `q=${isFinanceQuestion(text) ? "Y" : "n"} manage=${isManageIntent(text) ? "Y" : "n"} :: ${text}`,
  );
}

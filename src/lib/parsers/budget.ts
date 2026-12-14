import { findAmount, stripAmount } from "@/lib/parsers/amount";
import type { Category } from "@/types/database";

const FILLER_WORDS =
  /\b(masukin|masukkan|masuk|buat|untuk|anggaran|budget|alokasi|dana|bulan ini|sekarang|nih|dong|ya|sih|ke|di|dari|sebesar|senilai|total|saja|aja|yang|dengan|per|setiap)\b/gi;

function titleCase(value: string): string {
  return value
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Understand "masukin 2 juta buat persiapan nikah" → { amount: 2000000,
 * label: "Persiapan Nikah" }. Pure function, safe on client and server.
 */
export function parseBudgetIntent(text: string): {
  amount: number | null;
  label: string;
} {
  const match = findAmount(text);
  const amount = match ? match.amount : null;
  let rawLabel = match ? stripAmount(text, match) : text;
  rawLabel = rawLabel.replace(FILLER_WORDS, " ").replace(/\s+/g, " ").trim();

  return {
    amount,
    label: titleCase(rawLabel).slice(0, 40),
  };
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

/** Find an expense category that matches the free-text label. */
export function findExpenseCategory<
  T extends Pick<Category, "id" | "name" | "type">,
>(categories: T[], label: string): T | null {
  const target = normalize(label);
  if (!target) return null;

  const pool = categories.filter((category) => category.type === "expense");
  return (
    pool.find((category) => normalize(category.name) === target) ??
    pool.find((category) => {
      const current = normalize(category.name);
      return current.includes(target) || target.includes(current);
    }) ??
    null
  );
}

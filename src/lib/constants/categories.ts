import type { TransactionType } from "@/types/database";

/** Material Symbols icon name per category, with a safe fallback. */
export const CATEGORY_ICONS: Record<string, string> = {
  "Makanan & Minuman": "restaurant",
  Belanja: "shopping_bag",
  Transportasi: "directions_car",
  Tagihan: "receipt",
  Hiburan: "movie",
  Kesehatan: "health_and_safety",
  "Gaji Bulanan": "payments",
  Bonus: "redeem",
  Investasi: "show_chart",
  Lainnya: "category",
};

export function categoryIcon(name: string | null | undefined) {
  if (!name) return "category";
  return CATEGORY_ICONS[name] ?? "category";
}

export const TYPE_LABEL: Record<TransactionType, string> = {
  income: "Pemasukan",
  expense: "Pengeluaran",
};

/** Sentinel value for "create a new category" in budget forms. */
export const NEW_CATEGORY = "__new__";

import type { Category } from "@/types/database";

/** Aggregate confirmed expenses by category for the given month. */
export function aggregateExpenseByCategory(
  categories: Category[],
  transactions: { type: string; amount: number; category_id: string | null }[],
): {
  categoryId: string | null;
  categoryName: string;
  amount: number;
  percent: number;
}[] {
  const byCategory = new Map<string | null, { name: string; amount: number }>();

  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const key = tx.category_id ?? null;
    const existing = byCategory.get(key);
    const catName = categories.find((c) => c.id === key)?.name ?? "Lainnya";
    if (existing) {
      existing.amount += Number(tx.amount);
    } else {
      byCategory.set(key, { name: catName, amount: Number(tx.amount) });
    }
  }

  const total = Array.from(byCategory.values()).reduce(
    (sum, item) => sum + item.amount,
    0,
  );

  return Array.from(byCategory.entries())
    .map(([categoryId, item]) => ({
      categoryId,
      categoryName: item.name,
      amount: item.amount,
      percent: total > 0 ? (item.amount / total) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

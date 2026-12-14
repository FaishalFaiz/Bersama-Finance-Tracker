import type { Budget, Category } from "@/types/database";

/** Compute budget utilization for each budget row against confirmed expenses. */
export function computeBudgetUtilization(
  budgets: Budget[],
  categories: Category[],
  expensesByCategory: Record<string, number>,
) {
  return budgets.map((budget) => {
    const category = categories.find((c) => c.id === budget.category_id);
    const spent = expensesByCategory[budget.category_id] ?? 0;
    const amount = Number(budget.amount);
    const percent = amount > 0 ? (spent / amount) * 100 : 0;
    const remaining = amount - spent;

    return {
      id: budget.id,
      categoryName: category?.name ?? "Tanpa kategori",
      amount,
      spent,
      remaining,
      percent: Math.min(percent, 100),
      overBudget: spent > amount,
    };
  });
}

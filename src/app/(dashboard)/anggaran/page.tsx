import type { Metadata } from "next";
import { Suspense } from "react";
import { BudgetManager } from "@/components/anggaran/budget-manager";
import { requireUser } from "@/lib/auth";
import { isSchemaMissing } from "@/lib/supabase/errors";
import {
  getBudgets,
  getCategories,
  getTransactions,
} from "@/lib/supabase/queries";
import { wibDateKey } from "@/lib/utils/datetime";
import { currentMonthRange } from "@/lib/utils/period";
import type { Budget, Category } from "@/types/database";

export const metadata: Metadata = {
  title: "Anggaran",
  description: "Atur dan pantau anggaran bulanan per kategori.",
};

function AnggaranSkeleton() {
  return (
    <div className="space-y-6">
      <div className="bg-surface-container h-12 animate-pulse rounded-xl" />
      <div className="bg-surface-container-low h-64 animate-pulse rounded-xl" />
      <div className="bg-surface-container-low h-64 animate-pulse rounded-xl" />
    </div>
  );
}

async function AnggaranServerContent() {
  const user = await requireUser();

  let budgets: Budget[];
  let categories: Category[];
  let transactions: Awaited<ReturnType<typeof getTransactions>>;

  try {
    [budgets, categories, transactions] = await Promise.all([
      getBudgets(user.id),
      getCategories(user.id),
      getTransactions(user.id, undefined, 200),
    ]);
  } catch (error) {
    if (isSchemaMissing(error as { code?: string; message?: string })) {
      return null;
    }
    throw error;
  }

  const range = currentMonthRange();
  const monthKey = wibDateKey().slice(0, 7);
  const monthTransactions = transactions.filter((tx) => {
    const occurredAt = new Date(tx.occurred_at);
    return (
      occurredAt >= new Date(range.start) && occurredAt < new Date(range.end)
    );
  });

  const expenseByCategory = new Map<string, number>();
  for (const tx of monthTransactions) {
    if (tx.type !== "expense" || !tx.category_id) continue;
    expenseByCategory.set(
      tx.category_id,
      (expenseByCategory.get(tx.category_id) ?? 0) + Number(tx.amount),
    );
  }

  const budgetItems = budgets
    .filter((budget) => budget.period_start.slice(0, 7) === monthKey)
    .map((budget) => {
      const category = categories.find((c) => c.id === budget.category_id);
      const spent = expenseByCategory.get(budget.category_id) ?? 0;
      const amount = Number(budget.amount);
      const percent = amount > 0 ? (spent / amount) * 100 : 0;

      return {
        id: budget.id,
        categoryId: budget.category_id,
        categoryName: category?.name ?? "Tanpa kategori",
        categoryIcon: category?.icon ?? "category",
        amount,
        spent,
        remaining: amount - spent,
        percent: Math.min(percent, 100),
        overBudget: spent > amount,
        periodStart: budget.period_start,
        periodEnd: budget.period_end,
      };
    });

  const totalBudget = budgetItems.reduce((sum, b) => sum + b.amount, 0);
  const totalSpent = budgetItems.reduce((sum, b) => sum + b.spent, 0);

  return (
    <BudgetManager
      items={budgetItems}
      categories={categories}
      totalBudget={totalBudget}
      totalSpent={totalSpent}
      periodLabel={range.label}
    />
  );
}

export default function AnggaranPage() {
  return (
    <Suspense fallback={<AnggaranSkeleton />}>
      <AnggaranServerContent />
    </Suspense>
  );
}

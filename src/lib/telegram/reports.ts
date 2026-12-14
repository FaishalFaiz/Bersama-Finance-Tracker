import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { wibDateKey } from "@/lib/utils/datetime";
import type { DateRange } from "@/lib/utils/period";

export interface ReportCategory {
  name: string;
  amount: number;
}

export interface ReportBudget {
  name: string;
  amount: number;
  spent: number;
}

export interface MonthlyReport {
  range: DateRange;
  income: number;
  expense: number;
  balance: number;
  transactionCount: number;
  /** Expense categories sorted from largest to smallest. */
  categories: ReportCategory[];
  budgets: ReportBudget[];
  totalBudget: number;
  totalBudgetSpent: number;
}

export async function loadMonthlyReport(
  userId: string,
  range: DateRange,
): Promise<MonthlyReport> {
  const supabase = createAdminClient();
  // Budgets store period_start as the first day of their month.
  const budgetPeriodStart = wibDateKey(new Date(range.start));

  const [txResult, categoryResult, budgetResult] = await Promise.all([
    supabase
      .from("transactions")
      .select("type, amount, category_id")
      .eq("user_id", userId)
      .eq("status", "confirmed")
      .gte("occurred_at", range.start)
      .lt("occurred_at", range.end),
    supabase.from("categories").select("id, name").eq("user_id", userId),
    supabase
      .from("budgets")
      .select("category_id, amount")
      .eq("user_id", userId)
      .eq("period_start", budgetPeriodStart),
  ]);

  if (txResult.error) throw txResult.error;
  if (categoryResult.error) throw categoryResult.error;
  if (budgetResult.error) throw budgetResult.error;

  const categoryNames = new Map(
    (categoryResult.data ?? []).map((category) => [category.id, category.name]),
  );

  let income = 0;
  let expense = 0;
  let transactionCount = 0;
  const expenseByCategory = new Map<string, number>();

  for (const row of txResult.data ?? []) {
    const amount = Number(row.amount);
    transactionCount += 1;

    if (row.type === "income") {
      income += amount;
      continue;
    }

    expense += amount;
    if (row.category_id) {
      expenseByCategory.set(
        row.category_id,
        (expenseByCategory.get(row.category_id) ?? 0) + amount,
      );
    }
  }

  const categories = Array.from(expenseByCategory, ([categoryId, amount]) => ({
    name: categoryNames.get(categoryId) ?? "Tanpa kategori",
    amount,
  })).sort((a, b) => b.amount - a.amount);

  const budgets = (budgetResult.data ?? [])
    .map((budget) => ({
      name: categoryNames.get(budget.category_id) ?? "Tanpa kategori",
      amount: Number(budget.amount),
      spent: expenseByCategory.get(budget.category_id) ?? 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    range,
    income,
    expense,
    balance: income - expense,
    transactionCount,
    categories,
    budgets,
    totalBudget: budgets.reduce((sum, budget) => sum + budget.amount, 0),
    totalBudgetSpent: budgets.reduce((sum, budget) => sum + budget.spent, 0),
  };
}

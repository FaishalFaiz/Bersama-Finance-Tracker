import type { Metadata } from "next";
import { Suspense } from "react";
import { Icon } from "@/components/ui/icon";
import { requireUser } from "@/lib/auth";
import { isSchemaMissing } from "@/lib/supabase/errors";
import {
  getBudgets,
  getCategories,
  getTransactions,
} from "@/lib/supabase/queries";
import { cn } from "@/lib/utils/cn";
import { formatRupiah } from "@/lib/utils/format";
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
  const monthTransactions = transactions.filter((tx) => {
    const occurredAt = new Date(tx.occurred_at);
    return (
      occurredAt >= new Date(range.start) && occurredAt < new Date(range.end)
    );
  });

  const expenseByCategory = new Map<string | null, number>();
  for (const tx of monthTransactions) {
    if (tx.type !== "expense") continue;
    const key = tx.category_id ?? null;
    expenseByCategory.set(key, (expenseByCategory.get(key) ?? 0) + Number(tx.amount));
  }

  const budgetItems = budgets.map((budget) => {
    const category = categories.find((c) => c.id === budget.category_id);
    const spent = expenseByCategory.get(budget.category_id) ?? 0;
    const amount = Number(budget.amount);
    const percent = amount > 0 ? (spent / amount) * 100 : 0;
    const remaining = amount - spent;

    return {
      id: budget.id,
      categoryName: category?.name ?? "Tanpa kategori",
      categoryIcon: category?.icon ?? "category",
      amount,
      spent,
      remaining,
      percent: Math.min(percent, 100),
      overBudget: spent > amount,
      periodStart: budget.period_start,
      periodEnd: budget.period_end,
    };
  });

  const totalBudget = budgetItems.reduce((sum, b) => sum + b.amount, 0);
  const totalSpent = budgetItems.reduce((sum, b) => sum + b.spent, 0);

  return (
    <AnggaranClient
      budgetItems={budgetItems}
      totalBudget={totalBudget}
      totalSpent={totalSpent}
      categories={categories}
    />
  );
}

function AnggaranClient({
  budgetItems,
  totalBudget,
  totalSpent,
  categories,
}: {
  budgetItems: {
    id: string;
    categoryName: string;
    categoryIcon: string;
    amount: number;
    spent: number;
    remaining: number;
    percent: number;
    overBudget: boolean;
    periodStart: string;
    periodEnd: string;
  }[];
  totalBudget: number;
  totalSpent: number;
  categories: Category[];
}) {
  const expenseCategories = categories.filter((c) => c.type === "expense");

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline-md text-headline-md text-on-surface">
            Anggaran
          </h1>
          <p className="font-caption text-caption text-on-surface-variant">
            Atur batasan pengeluaran per kategori setiap bulannya
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 font-semibold transition-colors"
          >
            <Icon name="add" className="text-[18px]" />
            <span>Tambah Anggaran</span>
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-gutter md:grid-cols-2">
        <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
          <p className="font-caption text-caption text-on-surface-variant">
            Total Anggaran
          </p>
          <p className="font-headline-lg text-headline-lg text-on-surface tabular-nums tracking-tight">
            {formatRupiah(totalBudget)}
          </p>
        </div>
        <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
          <p className="font-caption text-caption text-on-surface-variant">
            Terpakai Bulan Ini
          </p>
          <p className={cn("font-headline-lg text-headline-lg tabular-nums tracking-tight", totalSpent > totalBudget ? "text-tertiary" : "text-primary")}>
            {formatRupiah(totalSpent)}
          </p>
        </div>
      </div>

      {/* Budget List */}
      <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface-container-low/50">
              <th className="px-4 py-3 font-label-md text-label-md text-on-surface-variant">
                Kategori
              </th>
              <th className="px-4 py-3 font-label-md text-label-md text-on-surface-variant text-right">
                Anggaran
              </th>
              <th className="px-4 py-3 font-label-md text-label-md text-on-surface-variant text-right">
                Terpakai
              </th>
              <th className="px-4 py-3 font-label-md text-label-md text-on-surface-variant text-right">
                Sisa
              </th>
              <th className="px-4 py-3 font-label-md text-label-md text-on-surface-variant text-right">
                %
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/40">
            {budgetItems.length > 0 ? (
              budgetItems.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-surface-container-low/40 transition-colors"
                >
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-container-low text-primary">
                        <Icon name={item.categoryIcon} className="text-[16px]" />
                      </div>
                      <span className="font-label-lg text-label-md text-on-surface truncate">
                        {item.categoryName}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4 font-label-md text-label-md text-on-surface tabular-nums text-right">
                    {formatRupiah(item.amount)}
                  </td>
                  <td className="px-4 py-4 font-label-md text-label-md tabular-nums text-right">
                    {formatRupiah(item.spent)}
                  </td>
                  <td className="px-4 py-4 font-label-md text-label-md tabular-nums text-right">
                    {formatRupiah(item.remaining)}
                  </td>
                  <td className="px-4 py-4 text-right">
                    <span className={cn("font-label-md text-label-md tabular-nums", item.overBudget ? "text-tertiary" : "text-primary")}>
                      {Math.round(item.percent)}%
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-fixed/40 text-primary">
                      <Icon name="tune" className="text-[26px]" />
                    </div>
                    <p className="font-title-md text-title-md text-on-surface">
                      Belum ada anggaran
                    </p>
                    <p className="font-body-md text-body-md text-on-surface-variant max-w-sm">
                      Tambah anggaran untuk mulai memantau pengeluaran per
                      kategori.
                    </p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Quick Add for Expense Categories without Budget */}
      {expenseCategories.length > budgetItems.length && (
        <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
          <h2 className="font-title-md text-title-md text-on-surface mb-3">
            Kategori Belum Punya Anggaran
          </h2>
          <p className="font-caption text-caption text-on-surface-variant">
            Tambah anggaran untuk kategori berikut agar terpantau:
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {expenseCategories
              .filter((cat) => !budgetItems.some((b) => b.categoryName === cat.name))
              .map((cat) => (
                <button
                  key={cat.id}
                  className="px-3 py-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-lowest text-on-surface-variant font-label-md text-label-md hover:bg-surface-container-low transition-colors"
                >
                  {cat.name}
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AnggaranPage() {
  return (
    <Suspense fallback={<AnggaranSkeleton />}>
      <AnggaranServerContent />
    </Suspense>
  );
}

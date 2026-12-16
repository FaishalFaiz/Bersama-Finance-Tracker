import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/ui/icon";
import { CategoryManager } from "@/components/dompet/category-manager";
import { WalletManager } from "@/components/dompet/wallet-manager";
import { requireUser } from "@/lib/auth";
import {
  getBudgets,
  getCategories,
  getLifetimeSummary,
  getTransactions,
  getWallets,
} from "@/lib/supabase/queries";
import { isSchemaMissing } from "@/lib/supabase/errors";
import { cn } from "@/lib/utils/cn";
import { formatRupiah, formatRupiahBalance } from "@/lib/utils/format";
import { currentMonthRange } from "@/lib/utils/period";
import { buildAllocationState } from "@/lib/wallets/allocation";
import type { Budget, Category, Transaction, Wallet } from "@/types/database";

export const metadata: Metadata = {
  title: "Dompet & Kategori",
  description: "Kelola dompet dan kategori keuangan Anda.",
};

function DompetSkeleton() {
  return (
    <div className="space-y-6">
      <div className="bg-surface-container h-12 animate-pulse rounded-xl" />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        <div className="bg-surface-container-low h-64 animate-pulse rounded-xl md:col-span-8" />
        <div className="bg-surface-container-low h-64 animate-pulse rounded-xl md:col-span-4" />
      </div>
    </div>
  );
}

function BudgetRow({
  budget,
}: {
  budget: {
    id: string;
    categoryName: string;
    amount: number;
    spent: number;
    percent: number;
    overBudget: boolean;
  };
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="font-label-md text-label-md text-on-surface">
          {budget.categoryName}
        </span>
        <span
          className={cn(
            "font-label-md text-label-md tabular-nums",
            budget.overBudget ? "text-tertiary" : "text-primary",
          )}
        >
          {Math.round(budget.percent)}%
        </span>
      </div>
      <div className="bg-surface-container-low h-1.5 w-full overflow-hidden rounded-full">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500",
            budget.overBudget ? "bg-tertiary-fixed-dim" : "bg-primary-container",
          )}
          style={{ width: `${Math.min(budget.percent, 100)}%` }}
        />
      </div>
    </div>
  );
}

async function DompetServerContent() {
  const user = await requireUser();

  let wallets: Wallet[];
  let categories: Category[];
  let transactions: Transaction[];
  let budgets: Budget[];
  let saldoUtama: number;

  try {
    const [walletRows, categoryRows, transactionRows, budgetRows, lifetime] =
      await Promise.all([
        getWallets(user.id),
        getCategories(user.id),
        getTransactions(user.id, undefined, 100),
        getBudgets(user.id),
        getLifetimeSummary(user.id),
      ]);
    wallets = walletRows;
    categories = categoryRows;
    transactions = transactionRows;
    budgets = budgetRows;
    saldoUtama = lifetime.balance;
  } catch (error) {
    if (isSchemaMissing(error as { code?: string; message?: string })) {
      return null;
    }
    throw error;
  }

  const range = currentMonthRange();
  const monthTransactions = transactions.filter((tx) => {
    const occurredAt = new Date(tx.occurred_at);
    return occurredAt >= new Date(range.start) && occurredAt < new Date(range.end);
  });

  const totalBalance = wallets.reduce((sum, w) => sum + Number(w.balance), 0);
  const allocation = buildAllocationState(saldoUtama, totalBalance);

  const expenseByCategory = new Map<string, number>();
  for (const tx of monthTransactions) {
    if (tx.type !== "expense" || !tx.category_id) continue;
    expenseByCategory.set(
      tx.category_id,
      (expenseByCategory.get(tx.category_id) ?? 0) + Number(tx.amount),
    );
  }
  const spentByCategory = Object.fromEntries(expenseByCategory);
  const totalExpense = Array.from(expenseByCategory.values()).reduce(
    (sum, amount) => sum + amount,
    0,
  );

  const budgetUtil = budgets.map((budget) => {
    const category = categories.find((c) => c.id === budget.category_id);
    const spent = expenseByCategory.get(budget.category_id) ?? 0;
    const amount = Number(budget.amount);
    const percent = amount > 0 ? (spent / amount) * 100 : 0;
    return {
      id: budget.id,
      categoryName: category?.name ?? "Tanpa kategori",
      amount,
      spent,
      remaining: amount - spent,
      percent: Math.min(percent, 100),
      overBudget: spent > amount,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-headline-md text-headline-md text-on-surface">
          Dompet & Kategori
        </h1>
        <p className="font-caption text-caption text-on-surface-variant">
          Dompet adalah pembagian dari saldo utama Anda
        </p>
      </div>

      <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-caption text-caption text-on-surface-variant">
              Saldo Utama
            </p>
            <h2 className="font-headline-lg text-headline-lg text-on-surface tabular-nums tracking-tight">
              {formatRupiahBalance(allocation.saldo)}
            </h2>
            <p className="font-caption text-caption text-on-surface-variant mt-1">
              Pemasukan dikurangi pengeluaran dari seluruh transaksi
            </p>
          </div>
          <div className="bg-primary-container text-on-primary flex h-12 w-12 shrink-0 items-center justify-center rounded-full">
            <Icon name="account_balance_wallet" className="text-[24px]" />
          </div>
        </div>

        <div className="border-outline-variant/40 mt-5 grid grid-cols-2 gap-3 border-t pt-4">
          <div>
            <p className="font-caption text-caption text-on-surface-variant">
              Terbagi ke dompet
            </p>
            <p className="font-title-md text-title-md text-on-surface tabular-nums">
              {formatRupiah(allocation.allocated)}
            </p>
          </div>
          <div>
            <p className="font-caption text-caption text-on-surface-variant">
              Belum dialokasikan
            </p>
            <p
              className={cn(
                "font-title-md text-title-md tabular-nums",
                allocation.overAllocated ? "text-error" : "text-primary",
              )}
            >
              {formatRupiahBalance(allocation.unallocated)}
            </p>
          </div>
        </div>

        {allocation.overAllocated && (
          <p className="font-caption text-caption text-error mt-3">
            Total dompet melebihi saldo utama. Kurangi saldo salah satu dompet supaya
            tidak ada dana yang terhitung dua kali.
          </p>
        )}
      </div>

      <section className="grid grid-cols-1 gap-gutter lg:grid-cols-12">
        <div className="lg:col-span-8">
          <WalletManager
            wallets={wallets}
            saldo={allocation.saldo}
            unallocated={Math.max(0, allocation.unallocated)}
          />
        </div>

        <div className="flex flex-col gap-gutter lg:col-span-4">
          <CategoryManager
            categories={categories}
            spentByCategory={spentByCategory}
            totalExpense={totalExpense}
          />

          <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-title-md text-title-md text-on-surface">
                Anggaran Bulanan
              </h2>
              <Link
                href="/anggaran"
                className="font-label-md text-label-md text-primary hover:underline"
              >
                Kelola
              </Link>
            </div>
            <div className="space-y-3">
              {budgetUtil.length > 0 ? (
                budgetUtil.map((budget) => (
                  <BudgetRow key={budget.id} budget={budget} />
                ))
              ) : (
                <p className="font-body-md text-body-md text-on-surface-variant py-4 text-center">
                  Belum ada anggaran yang ditetapkan.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function DompetPage() {
  return (
    <Suspense fallback={<DompetSkeleton />}>
      <DompetServerContent />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { Icon } from "@/components/ui/icon";
import { requireUser } from "@/lib/auth";
import { categoryIcon } from "@/lib/constants/categories";
import {
  getBudgets,
  getCategories,
  getTransactions,
  getWallets,
} from "@/lib/supabase/queries";
import { isSchemaMissing } from "@/lib/supabase/errors";
import { cn } from "@/lib/utils/cn";
import { formatRupiah } from "@/lib/utils/format";
import { currentMonthRange } from "@/lib/utils/period";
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

async function DompetServerContent() {
  const user = await requireUser();

  let wallets: Wallet[];
  let categories: Category[];
  let transactions: Transaction[];
  let budgets: Budget[];

  try {
    [wallets, categories, transactions, budgets] = await Promise.all([
      getWallets(user.id),
      getCategories(user.id),
      getTransactions(user.id, undefined, 100),
      getBudgets(user.id),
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

  const totalBalance = wallets.reduce(
    (sum, w) => sum + Number(w.balance),
    0,
  );

  const expenseByCategory = new Map<string | null, number>();
  for (const tx of monthTransactions) {
    if (tx.type !== "expense") continue;
    const key = tx.category_id ?? null;
    expenseByCategory.set(key, (expenseByCategory.get(key) ?? 0) + Number(tx.amount));
  }
  const totalExpense = Array.from(expenseByCategory.values()).reduce(
    (sum, a) => sum + a,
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
      categoryIcon: category?.icon ?? "category",
      amount,
      spent,
      remaining: amount - spent,
      percent: Math.min(percent, 100),
      overBudget: spent > amount,
    };
  });

  return (
    <DompetClient
      wallets={wallets}
      categories={categories}
      transactions={monthTransactions}
      totalBalance={totalBalance}
      totalExpense={totalExpense}
      expenseByCategory={expenseByCategory}
      budgetUtil={budgetUtil}
    />
  );
}

function WalletCard({
  wallet,
  totalBalance,
}: {
  wallet: Wallet;
  totalBalance: number;
}) {
  const percentOfTotal =
    totalBalance > 0 ? (Number(wallet.balance) / totalBalance) * 100 : 0;

  return (
    <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-5 flex flex-col justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-fixed/40 text-primary">
          <Icon name={wallet.icon ?? "account_balance_wallet"} className="text-[20px]" />
        </div>
        <div className="min-w-0">
          <h3 className="font-label-lg text-label-lg text-on-surface truncate">
            {wallet.name}
          </h3>
          {wallet.description && (
            <p className="font-caption text-caption text-on-surface-variant truncate">
              {wallet.description}
            </p>
          )}
        </div>
      </div>
      <div className="flex items-baseline justify-between">
        <span className="font-headline-sm text-headline-sm text-on-surface tabular-nums">
          {formatRupiah(Number(wallet.balance))}
        </span>
        <span className="font-caption text-caption text-on-surface-variant tabular-nums">
          {percentOfTotal.toFixed(0)}% dari total
        </span>
      </div>
    </div>
  );
}

function CategoryRow({
  category,
  spent,
  totalExpense,
}: {
  category: Category;
  spent: number;
  totalExpense: number;
}) {
  const percent = totalExpense > 0 ? (spent / totalExpense) * 100 : 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-container-low text-primary">
            <Icon name={categoryIcon(category.name)} className="text-[16px]" />
          </div>
          <span className="font-label-md text-label-md text-on-surface truncate">
            {category.name}
          </span>
        </div>
        <span className="font-label-md text-label-md text-on-surface-variant tabular-nums">
          {formatRupiah(spent)}
        </span>
      </div>
      <div className="w-full h-1.5 rounded-full bg-surface-container-low overflow-hidden">
        <div
          className="h-full rounded-full bg-primary-container transition-all duration-500"
          style={{ width: `${Math.min(percent, 100)}%` }}
        />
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
    categoryIcon: string;
    amount: number;
    spent: number;
    remaining: number;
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
        <span className={cn("font-label-md text-label-md tabular-nums", budget.overBudget ? "text-tertiary" : "text-primary")}>
          {Math.round(budget.percent)}%
        </span>
      </div>
      <div className="w-full h-1.5 rounded-full bg-surface-container-low overflow-hidden">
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

function DompetClient({
  wallets,
  categories,
  transactions,
  totalBalance,
  totalExpense,
  expenseByCategory,
  budgetUtil,
}: {
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  totalBalance: number;
  totalExpense: number;
  expenseByCategory: Map<string | null, number>;
  budgetUtil: {
    id: string;
    categoryName: string;
    categoryIcon: string;
    amount: number;
    spent: number;
    remaining: number;
    percent: number;
    overBudget: boolean;
  }[];
}) {
  const expenseCategories = categories.filter((c) => c.type === "expense");

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline-md text-headline-md text-on-surface">
            Dompet & Kategori
          </h1>
          <p className="font-caption text-caption text-on-surface-variant">
            Kelola dompet dan kategori pengeluaran Anda
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface px-3 py-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-lowest transition-colors"
          >
            <Icon name="add" className="text-[18px]" />
            <span className="hidden sm:inline">Tambah</span>
          </button>
        </div>
      </div>

      <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-caption text-caption text-on-surface-variant">
              Total Saldo Dompet
            </p>
            <h2 className="font-headline-lg text-headline-lg text-on-surface tabular-nums tracking-tight">
              {formatRupiah(totalBalance)}
            </h2>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary">
            <Icon name="account_balance_wallet" className="text-[24px]" />
          </div>
        </div>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
        <div className="lg:col-span-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-title-md text-title-md text-on-surface">
              Dompet Saya
            </h2>
            <p className="font-caption text-caption text-on-surface-variant">
              Alokasi dana Anda di setiap dompet
            </p>
          </div>
          <div className="grid grid-cols-1 gap-gutter md:grid-cols-3">
            {wallets.length > 0 ? (
              wallets.map((wallet) => (
                <WalletCard key={wallet.id} wallet={wallet} totalBalance={totalBalance} />
              ))
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-outline-variant/60 bg-surface-container-low/40 px-6 py-12 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-fixed/40 text-primary">
                  <Icon name="account_balance_wallet" className="text-[26px]" />
                </div>
                <p className="font-title-md text-title-md text-on-surface">
                  Belum ada dompet
                </p>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  Tambah dompet untuk mulai mengelola alokasi dana.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-gutter">
          <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
            <h2 className="font-title-md text-title-md text-on-surface mb-4">
              Kategori Pengeluaran
            </h2>
            <div className="space-y-3">
              {expenseCategories.length > 0 ? (
                expenseCategories.map((category) => {
                  const spent = expenseByCategory.get(category.id) ?? 0;
                  return (
                    <CategoryRow
                      key={category.id}
                      category={category}
                      spent={spent}
                      totalExpense={totalExpense}
                    />
                  );
                })
              ) : (
                <p className="font-body-md text-body-md text-on-surface-variant text-center py-4">
                  Belum ada kategori pengeluaran.
                </p>
              )}
            </div>
          </div>

          <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
            <h2 className="font-title-md text-title-md text-on-surface mb-4">
              Anggaran Bulanan
            </h2>
            <div className="space-y-3">
              {budgetUtil.length > 0 ? (
                budgetUtil.map((budget) => (
                  <BudgetRow key={budget.id} budget={budget} />
                ))
              ) : (
                <p className="font-body-md text-body-md text-on-surface-variant text-center py-4">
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

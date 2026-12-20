import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { AddTransactionButton } from "@/components/transactions/add-transaction-button";
import { SetupRequired } from "@/components/dashboard/setup-required";
import { requireUser } from "@/lib/auth";
import { categoryIcon } from "@/lib/constants/categories";
import {
  getCategories,
  getMonthlySummary,
  getProfile,
  getTelegramIdentity,
  getTransactions,
  getWallets,
} from "@/lib/supabase/queries";
import { isSchemaMissing } from "@/lib/supabase/errors";
import { cn } from "@/lib/utils/cn";
import {
  formatDayLabel,
  formatRupiah,
  formatRupiahBalance,
  formatRupiahSigned,
  formatTime,
} from "@/lib/utils/format";
import { currentMonthRange } from "@/lib/utils/period";

export const metadata: Metadata = {
  title: "Dasbor",
  description: "Ringkasan keuangan Anda di Bersama.",
};

function MetricCard({
  label,
  value,
  caption,
  icon,
  tone = "neutral",
  badge,
}: {
  label: string;
  value: string;
  caption: string;
  icon?: string;
  tone?: "neutral" | "income" | "expense";
  badge?: string;
}) {
  return (
    <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest flex flex-col justify-between rounded-xl border p-6">
      <div className="mb-3 flex items-center justify-between">
        <span className="font-label-lg text-label-lg text-on-surface-variant">
          {label}
        </span>
        {badge ? (
          <span className="bg-primary-fixed/50 font-label-md text-label-md text-on-primary-fixed-variant rounded-full px-2.5 py-1">
            {badge}
          </span>
        ) : (
          icon && (
            <span
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full",
                tone === "income"
                  ? "bg-primary-fixed/40 text-primary"
                  : "bg-tertiary-fixed/60 text-tertiary",
              )}
            >
              <Icon name={icon} className="text-[20px]" />
            </span>
          )
        )}
      </div>
      <div className="font-headline-md text-headline-md text-on-surface sm:text-headline-lg tracking-tight tabular-nums">
        {value}
      </div>
      <p className="font-caption text-caption text-on-surface-variant mt-2">{caption}</p>
    </div>
  );
}

function WalletCard({
  name,
  description,
  icon,
  balance,
}: {
  name: string;
  description: string | null;
  icon: string | null;
  balance: number;
}) {
  return (
    <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest flex flex-col justify-between gap-3 rounded-xl border p-5">
      <div className="flex items-center gap-3">
        <div className="bg-primary-fixed/40 text-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
          <Icon name={icon ?? "account_balance_wallet"} className="text-[20px]" />
        </div>
        <div className="min-w-0">
          <h3 className="font-label-lg text-label-lg text-on-surface truncate">{name}</h3>
          {description && (
            <p className="font-caption text-caption text-on-surface-variant truncate">
              {description}
            </p>
          )}
        </div>
      </div>
      <div className="font-headline-sm text-headline-sm text-on-surface tabular-nums">
        {formatRupiah(balance)}
      </div>
    </div>
  );
}

function BudgetCard({
  categoryName,
  amount,
  spent,
  percent,
  remaining,
  overBudget,
}: {
  categoryName: string;
  amount: number;
  spent: number;
  percent: number;
  remaining: number;
  overBudget: boolean;
}) {
  const barColor = overBudget ? "bg-tertiary-fixed-dim" : "bg-primary-container";
  return (
    <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-title-md text-title-md text-on-surface">Target Anggaran</h2>
        <span
          className={cn(
            "font-label-md text-label-md tabular-nums",
            overBudget ? "text-tertiary" : "text-primary",
          )}
        >
          {Math.round(percent)}% terpakai
        </span>
      </div>
      <div className="mb-2 flex items-baseline justify-between">
        <span className="font-headline-sm text-headline-sm text-on-surface tabular-nums">
          {formatRupiah(spent)}
        </span>
        <span className="font-caption text-caption text-on-surface-variant tabular-nums">
          dari {formatRupiah(amount)}
        </span>
      </div>
      <div className="bg-surface-container-low h-2.5 w-full overflow-hidden rounded-full">
        <div
          className={cn("h-full rounded-full transition-all duration-500", barColor)}
          style={{ width: `${Math.min(percent, 100)}%` }}
        />
      </div>
      <p className="font-caption text-caption text-on-surface-variant mt-3">
        {remaining >= 0
          ? `Sisa anggaran ${formatRupiahBalance(remaining)} untuk bulan ini.`
          : `Melebihi anggaran ${formatRupiahBalance(Math.abs(remaining))} bulan ini.`}
      </p>
    </div>
  );
}

function SpendingShare({
  categoryName,
  percent,
  amount,
}: {
  categoryName: string;
  percent: number;
  amount: number;
}) {
  return (
    <div className="mb-4">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="font-label-lg text-label-lg text-on-surface">
          {categoryName}
        </span>
        <span className="font-label-md text-label-md text-on-surface-variant tabular-nums">
          {Math.round(percent)}% · {formatRupiah(amount)}
        </span>
      </div>
      <div className="bg-surface-container-low h-2 w-full overflow-hidden rounded-full">
        <div
          className="bg-primary-container h-full rounded-full transition-all duration-500"
          style={{ width: `${Math.min(percent, 100)}%` }}
        />
      </div>
    </div>
  );
}

function TransactionRow({
  transaction,
  categoryName,
}: {
  transaction: NonNullable<Awaited<ReturnType<typeof getTransactions>>>[number];
  categoryName: string;
}) {
  const occurredAt = new Date(transaction.occurred_at);
  const isIncome = transaction.type === "income";
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="bg-surface-container-low text-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
          <Icon name={categoryIcon(categoryName)} className="text-[20px]" />
        </div>
        <div className="min-w-0">
          <p className="font-label-lg text-label-lg text-on-surface truncate">
            {transaction.merchant ?? transaction.description ?? "Transaksi"}
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            <span className="font-caption text-caption text-on-surface-variant">
              {formatDayLabel(occurredAt)}, {formatTime(occurredAt)}
            </span>
            <span
              className={cn(
                "bg-surface-container-low font-label-md text-label-md text-on-surface-variant rounded-full px-2 py-0.5",
                isIncome ? "bg-primary-fixed/40 text-on-primary-fixed-variant" : "",
              )}
            >
              {categoryName}
            </span>
          </div>
        </div>
      </div>
      <span
        className={cn(
          "font-title-md text-title-md shrink-0 tabular-nums",
          isIncome ? "text-primary" : "text-tertiary",
        )}
      >
        {formatRupiahSigned(isIncome ? transaction.amount : -transaction.amount)}
      </span>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="bg-surface-container h-20 animate-pulse rounded-xl" />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="bg-surface-container-low h-36 animate-pulse rounded-xl" />
        <div className="bg-surface-container-low h-36 animate-pulse rounded-xl" />
        <div className="bg-surface-container-low h-36 animate-pulse rounded-xl" />
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="bg-surface-container-low h-32 animate-pulse rounded-xl" />
        <div className="bg-surface-container-low h-32 animate-pulse rounded-xl" />
        <div className="bg-surface-container-low h-32 animate-pulse rounded-xl" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="bg-surface-container-low h-64 animate-pulse rounded-xl lg:col-span-8" />
        <div className="bg-surface-container-low h-64 animate-pulse rounded-xl lg:col-span-4" />
      </div>
    </div>
  );
}

async function DashboardContent() {
  const user = await requireUser();
  const range = currentMonthRange();

  let data;
  try {
    data = await Promise.all([
      getProfile(user.id),
      getWallets(user.id),
      getCategories(user.id),
      getTransactions(user.id, range, 50),
      getMonthlySummary(user.id, range),
      getTelegramIdentity(user.id),
    ]);
  } catch (error) {
    if (isSchemaMissing(error as { code?: string; message?: string })) {
      return <SetupRequired />;
    }
    throw error;
  }

  const [profile, wallets, categories, transactions, summary, telegramIdentity] = data;

  const name = profile?.display_name ?? user.email?.split("@")[0] ?? "Sahabat";
  const botHandle = process.env.TELEGRAM_BOT_USERNAME ?? "BersamaFinanceBot";
  const telegramUrl = `https://t.me/${botHandle}`;
  const categoryNames = new Map(
    categories.map((category) => [category.id, category.name]),
  );

  // Aggregate expense by category for porsi pengeluaran
  const expenseByCategory = new Map<string | null, number>();
  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const key = tx.category_id ?? null;
    expenseByCategory.set(key, (expenseByCategory.get(key) ?? 0) + Number(tx.amount));
  }
  const totalExpense = Array.from(expenseByCategory.values()).reduce(
    (sum, amount) => sum + amount,
    0,
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-headline-md text-headline-md text-on-surface">Dasbor</h1>
          <p className="font-caption text-caption text-on-surface-variant">
            Ringkasan keuangan bulan ini
          </p>
        </div>
        <AddTransactionButton
          categories={categories}
          wallets={wallets}
          className="self-start sm:self-auto"
        />
      </section>

      {/* Telegram Connection Status Banner */}
      <section className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest flex flex-col justify-between gap-4 rounded-xl border p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="flex items-start gap-3.5 sm:items-center">
          <div className="bg-primary-fixed/50 text-primary flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
            <Icon name="send" filled className="text-[24px]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-title-md text-title-md text-on-surface">
                {telegramIdentity ? "Terhubung dengan Telegram" : "Hubungkan Telegram"}
              </h1>
              {telegramIdentity ? (
                <span className="bg-primary-fixed/50 font-label-md text-label-md text-on-primary-fixed-variant inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5">
                  <span className="bg-primary-container h-1.5 w-1.5 rounded-full" />
                  Aktif
                </span>
              ) : (
                <span className="bg-tertiary-fixed/60 font-label-md text-label-md text-tertiary inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5">
                  <span className="bg-tertiary h-1.5 w-1.5 rounded-full" />
                  Belum terhubung
                </span>
              )}
            </div>
            <p className="font-body-md text-body-md text-on-surface-variant mt-0.5">
              {telegramIdentity
                ? "Kirim pesan atau foto struk kapan saja untuk mencatat otomatis ke dasbor ini."
                : "Buat kode tautan di dasbor, lalu kirim /start KODE ke bot Telegram."}
            </p>
          </div>
        </div>
        {telegramIdentity ? (
          <a
            href={telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 transition-all duration-200 active:scale-95"
          >
            <span>Buka Telegram</span>
            <Icon name="open_in_new" className="text-[18px]" />
          </a>
        ) : (
          <Link
            href="/web?generate=1"
            className="bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 transition-all duration-200 active:scale-95"
          >
            <span>Buat Kode Tautan</span>
            <Icon name="link" className="text-[18px]" />
          </Link>
        )}
      </section>

      {/* Top Metric Cards */}
      <section className="gap-gutter grid grid-cols-1 md:grid-cols-3">
        <MetricCard
          label="Saldo Bulan Ini"
          value={formatRupiahBalance(summary.balance)}
          caption="Tersisa dari total pemasukan bulan ini"
          badge={range.label}
        />
        <MetricCard
          label="Pemasukan"
          value={formatRupiah(summary.income)}
          caption={`${summary.incomeCount} transaksi pemasukan`}
          icon="arrow_downward"
          tone="income"
        />
        <MetricCard
          label="Pengeluaran"
          value={formatRupiah(summary.expense)}
          caption={`${summary.expenseCount} transaksi pengeluaran`}
          icon="arrow_upward"
          tone="expense"
        />
      </section>

      {/* Dompet Saya */}
      {wallets.length > 0 ? (
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-title-md text-title-md text-on-surface">Dompet Saya</h2>
            <button
              className="bg-primary-fixed/50 text-on-primary-fixed-variant font-label-md text-label-md hover:bg-primary-fixed inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all duration-200 active:scale-95"
              type="button"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              <span>Tambah Dompet</span>
            </button>
          </div>
          <div className="gap-gutter grid grid-cols-1 md:grid-cols-3">
            {wallets.map((wallet) => (
              <WalletCard
                key={wallet.id}
                name={wallet.name}
                description={wallet.description}
                icon={wallet.icon}
                balance={Number(wallet.balance)}
              />
            ))}
          </div>
        </section>
      ) : null}

      {/* Main Detail Grid: Transaksi Terbaru & Ringkasan Anggaran */}
      <section className="gap-gutter grid grid-cols-1 lg:grid-cols-12">
        {/* Transaksi Terbaru (8 columns) */}
        <div
          className={cn(
            "ambient-shadow border-outline-variant/50 bg-surface-container-lowest flex flex-col rounded-xl border p-6 lg:col-span-8",
            transactions.length === 0 ? "h-[400px]" : "",
          )}
        >
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-title-md text-title-md text-on-surface">
                Transaksi Terbaru
              </h2>
              <p className="font-caption text-caption text-on-surface-variant">
                Dicatat dari Telegram, struk, dan input manual
              </p>
            </div>
            <a
              href="/riwayat"
              className="font-label-md text-label-md text-primary hover:underline"
            >
              Lihat Semua
            </a>
          </div>
          <div className="divide-outline-variant/40 divide-y" id="transaction-list">
            {transactions.length === 0 ? (
              <div className="border-outline-variant/60 bg-surface-container-low/40 flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-12 text-center">
                <div className="bg-primary-fixed/40 text-primary flex h-14 w-14 items-center justify-center rounded-full">
                  <Icon name="receipt_long" className="text-[26px]" />
                </div>
                <div className="space-y-1">
                  <p className="font-title-md text-title-md text-on-surface">
                    Belum ada transaksi bulan ini
                  </p>
                  <p className="font-body-md text-body-md text-on-surface-variant max-w-sm">
                    Mulai catat lewat Telegram. Contoh:{" "}
                    <span className="font-medium">kopi 25rb</span> atau kirim foto struk
                    belanja.
                  </p>
                </div>
                <a
                  href={telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary mt-1 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 font-semibold transition-colors"
                >
                  <Icon name="send" className="text-[18px]" />
                  Catat Transaksi Pertama
                </a>
              </div>
            ) : (
              transactions.map((transaction) => {
                const categoryName =
                  transaction.category_id && categoryNames.get(transaction.category_id)
                    ? categoryNames.get(transaction.category_id)!
                    : "Lainnya";
                return (
                  <TransactionRow
                    key={transaction.id}
                    transaction={transaction}
                    categoryName={categoryName}
                  />
                );
              })
            )}
          </div>
        </div>

        {/* Ringkasan Anggaran & Porsi Pengeluaran (4 columns) */}
        <div className="gap-gutter flex flex-col lg:col-span-4">
          <BudgetCard
            categoryName="Semua Kategori"
            amount={summary.income}
            spent={summary.expense}
            percent={summary.income > 0 ? (summary.expense / summary.income) * 100 : 0}
            remaining={summary.balance}
            overBudget={summary.expense > summary.income}
          />

          <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest flex-1 rounded-xl border p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-title-md text-title-md text-on-surface">
                Porsi Pengeluaran
              </h2>
              <a
                href="/laporan"
                className="font-label-md text-label-md text-primary hover:underline"
              >
                Detail
              </a>
            </div>
            <div className="space-y-4">
              {Array.from(expenseByCategory.entries()).map(([categoryId, amount]) => {
                const categoryName =
                  categoryId && categoryNames.get(categoryId)
                    ? categoryNames.get(categoryId)!
                    : "Lainnya";
                const percent = totalExpense > 0 ? (amount / totalExpense) * 100 : 0;
                return (
                  <SpendingShare
                    key={categoryId ?? categoryName}
                    categoryName={categoryName}
                    percent={percent}
                    amount={amount}
                  />
                );
              })}
              {expenseByCategory.size === 0 && (
                <div className="border-outline-variant/60 bg-surface-container-low/40 flex h-32 items-center justify-center rounded-xl border border-dashed">
                  <div className="font-body-md text-body-md text-on-surface-variant flex items-center gap-2">
                    <Icon name="donut_large" className="text-primary text-[22px]" />
                    Belum ada data pengeluaran
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}

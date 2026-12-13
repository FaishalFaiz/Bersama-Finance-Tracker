import type { Metadata } from "next";
import { Suspense } from "react";
import { Icon } from "@/components/ui/icon";
import { SetupRequired } from "@/components/dashboard/setup-required";
import { requireUser } from "@/lib/auth";
import { categoryIcon } from "@/lib/constants/categories";
import {
  getCategories,
  getMonthlySummary,
  getProfile,
  getTransactions,
} from "@/lib/supabase/queries";
import { isSchemaMissing } from "@/lib/supabase/errors";
import { cn } from "@/lib/utils/cn";
import {
  formatDayLabel,
  formatRupiah,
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

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="bg-surface-container h-24 animate-pulse rounded-xl" />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="bg-surface-container-low h-36 animate-pulse rounded-xl" />
        <div className="bg-surface-container-low h-36 animate-pulse rounded-xl" />
        <div className="bg-surface-container-low h-36 animate-pulse rounded-xl" />
      </div>
      <div className="bg-surface-container-low h-72 animate-pulse rounded-xl" />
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
      getMonthlySummary(user.id, range),
      getTransactions(user.id, range, 8),
      getCategories(user.id),
    ]);
  } catch (error) {
    if (isSchemaMissing(error as { code?: string; message?: string })) {
      return <SetupRequired />;
    }
    throw error;
  }

  const [profile, summary, transactions, categories] = data;

  const name = profile?.display_name ?? user.email?.split("@")[0] ?? "Sahabat";
  const botHandle = process.env.TELEGRAM_BOT_USERNAME ?? "BersamaFinanceBot";
  const telegramUrl = `https://t.me/${botHandle}`;
  const categoryNames = new Map(
    categories.map((category) => [category.id, category.name]),
  );

  return (
    <div className="space-y-6">
      {/* Welcome + Telegram banner */}
      <section className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest flex flex-col justify-between gap-4 rounded-xl border p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-start gap-3.5 sm:items-center">
          <div className="bg-primary-fixed/50 text-primary flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
            <Icon name="send" filled className="text-[24px]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-title-md text-title-md text-on-surface">
                Halo, {name}! Terhubung dengan Telegram
              </h1>
              <span className="bg-primary-fixed/50 font-label-md text-label-md text-on-primary-fixed-variant inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5">
                <span className="bg-primary-container h-1.5 w-1.5 rounded-full" />
                Aktif
              </span>
            </div>
            <p className="font-body-md text-body-md text-on-surface-variant mt-0.5">
              Kirim pesan atau foto struk kapan saja untuk mencatat otomatis ke dasbor
              ini.
            </p>
          </div>
        </div>
        <a
          href={telegramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 transition-all duration-200 active:scale-95"
        >
          <span>Buka Telegram</span>
          <Icon name="open_in_new" className="text-[18px]" />
        </a>
      </section>

      {/* Metrics */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <MetricCard
          label="Saldo Bulan Ini"
          value={formatRupiah(summary.balance)}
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

      {/* Recent transactions */}
      <section className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-title-md text-title-md text-on-surface">
              Transaksi Terbaru
            </h2>
            <p className="font-caption text-caption text-on-surface-variant">
              Dicatat otomatis dari pesan dan struk Telegram
            </p>
          </div>
          <span className="bg-surface-container-low font-label-md text-label-md text-on-surface-variant rounded-full px-2.5 py-1">
            {range.label}
          </span>
        </div>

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
          <div className="divide-outline-variant/40 divide-y">
            {transactions.map((transaction) => {
              const occurredAt = new Date(transaction.occurred_at);
              const categoryName = transaction.category_id
                ? (categoryNames.get(transaction.category_id) ?? "Lainnya")
                : "Lainnya";

              return (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between gap-4 py-4"
                >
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
                        <span className="bg-surface-container-low font-label-md text-label-md text-on-surface-variant rounded-full px-2 py-0.5">
                          {categoryName}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "font-title-md text-title-md shrink-0 tabular-nums",
                      transaction.type === "income" ? "text-primary" : "text-tertiary",
                    )}
                  >
                    {formatRupiahSigned(
                      transaction.type === "income"
                        ? transaction.amount
                        : -transaction.amount,
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Budget placeholder (Phase 3) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-title-md text-title-md text-on-surface">
              Target Anggaran
            </h2>
            <span className="font-label-md text-label-md text-on-surface-variant">
              Segera
            </span>
          </div>
          <div className="mb-2 flex items-baseline justify-between">
            <span className="font-headline-sm text-headline-sm text-on-surface tabular-nums">
              {formatRupiah(0)}
            </span>
            <span className="font-caption text-caption text-on-surface-variant tabular-nums">
              dari {formatRupiah(0)}
            </span>
          </div>
          <div className="bg-surface-container-low h-2.5 w-full overflow-hidden rounded-full">
            <div className="bg-primary-container h-full w-0 rounded-full" />
          </div>
          <p className="font-caption text-caption text-on-surface-variant mt-3">
            Pengaturan anggaran bulanan akan tersedia di fase berikutnya.
          </p>
        </div>

        <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6 lg:col-span-8">
          <h2 className="font-title-md text-title-md text-on-surface">
            Porsi Pengeluaran
          </h2>
          <p className="font-caption text-caption text-on-surface-variant mt-1">
            Grafik kategori akan muncul setelah ada transaksi.
          </p>
          <div className="border-outline-variant/60 bg-surface-container-low/40 mt-6 flex h-32 items-center justify-center rounded-xl border border-dashed">
            <div className="font-body-md text-body-md text-on-surface-variant flex items-center gap-2">
              <Icon name="donut_large" className="text-primary text-[22px]" />
              Belum ada data pengeluaran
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

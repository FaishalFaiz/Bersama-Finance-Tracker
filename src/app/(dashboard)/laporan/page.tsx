import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { isSchemaMissing } from "@/lib/supabase/errors";
import { getTransactions } from "@/lib/supabase/queries";
import { currentMonthRange } from "@/lib/utils/period";
import { LaporanClient } from "@/components/dashboard/laporan-client";
import type { Transaction } from "@/types/database";

export const metadata: Metadata = {
  title: "Laporan & Wawasan",
  description: "Laporan dan wawasan keuangan bulanan Anda.",
};

function LaporanSkeleton() {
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

async function LaporanServerContent() {
  const user = await requireUser();
  const range = currentMonthRange();

  let transactions: Transaction[];
  try {
    transactions = await getTransactions(user.id, range, 200);
  } catch (error) {
    if (isSchemaMissing(error as { code?: string; message?: string })) {
      return null;
    }
    throw error;
  }

  // Daily expense trend
  const dailyExpense = new Map<string, number>();
  const dailyIncome = new Map<string, number>();
  for (const tx of transactions) {
    const dateKey = new Date(tx.occurred_at).toISOString().slice(0, 10);
    if (tx.type === "expense") {
      dailyExpense.set(dateKey, (dailyExpense.get(dateKey) ?? 0) + Number(tx.amount));
    } else {
      dailyIncome.set(dateKey, (dailyIncome.get(dateKey) ?? 0) + Number(tx.amount));
    }
  }

  const chartData = Array.from(
    new Set([...dailyExpense.keys(), ...dailyIncome.keys()]),
  )
    .sort()
    .map((date) => ({
      date,
      pemasukan: Number(dailyIncome.get(date) ?? 0),
      pengeluaran: Number(dailyExpense.get(date) ?? 0),
    }));

  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const totalExpense = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  return (
    <LaporanClient
      chartData={chartData}
      totalIncome={totalIncome}
      totalExpense={totalExpense}
    />
  );
}

export default function LaporanPage() {
  return (
    <Suspense fallback={<LaporanSkeleton />}>
      <LaporanServerContent />
    </Suspense>
  );
}

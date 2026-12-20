import type { Metadata } from "next";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { isSchemaMissing } from "@/lib/supabase/errors";
import { countTransactionsAction, getTransactionsAction } from "@/actions/transactions";
import { getCategories, getWallets } from "@/lib/supabase/queries";
import { currentMonthRange } from "@/lib/utils/period";
import { RiwayatClient } from "@/components/dashboard/riwayat-client";
import type { Category, Transaction, Wallet } from "@/types/database";

export const metadata: Metadata = {
  title: "Riwayat Transaksi",
  description: "Riwayat lengkap transaksi keuangan Anda.",
};

function RiwayatSkeleton() {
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

async function RiwayatServerContent({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  const params = await searchParams;
  const range = currentMonthRange();
  const page = Number(params.page) || 1;
  const filterType = (params.filter as "all" | "income" | "expense") || "all";
  const search = (params.search as string) || "";

  let rows: Transaction[];
  let totalCount: number;
  let categories: Category[];
  let wallets: Wallet[];
  try {
    [rows, totalCount, categories, wallets] = await Promise.all([
      getTransactionsAction(
        user.id,
        range,
        20,
        (page - 1) * 20,
        filterType === "all" ? undefined : filterType,
      ),
      countTransactionsAction(
        user.id,
        range,
        filterType === "all" ? undefined : filterType,
      ),
      getCategories(user.id),
      getWallets(user.id),
    ]);
  } catch (error) {
    if (isSchemaMissing(error as { code?: string; message?: string })) {
      return null;
    }
    throw error;
  }

  return (
    <RiwayatClient
      initialTransactions={rows}
      initialTotalCount={totalCount}
      categories={categories}
      wallets={wallets}
      userId={user.id}
      range={range}
      initialPage={page}
      initialFilter={filterType}
      initialSearch={search}
    />
  );
}

export default function RiwayatPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<RiwayatSkeleton />}>
      <RiwayatServerContent searchParams={searchParams} />
    </Suspense>
  );
}

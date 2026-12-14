"use client";

import { useEffect, useState, useTransition } from "react";
import { Icon } from "@/components/ui/icon";
import { categoryIcon } from "@/lib/constants/categories";
import {
  countTransactionsAction,
  getTransactionsAction,
} from "@/actions/transactions";
import { cn } from "@/lib/utils/cn";
import {
  formatDayLabel,
  formatRupiah,
  formatRupiahSigned,
  formatTime,
} from "@/lib/utils/format";
import type { Transaction } from "@/types/database";

type FilterType = "all" | "income" | "expense";

interface RiwayatClientProps {
  initialTransactions: Transaction[];
  initialTotalCount: number;
  userId: string;
  range: { start: string; end: string };
  initialPage?: number;
  initialFilter?: FilterType;
  initialSearch?: string;
}

const PAGE_SIZE = 20;

export function RiwayatClient({
  initialTransactions,
  initialTotalCount,
  userId,
  range,
  initialPage = 1,
  initialFilter = "all",
  initialSearch = "",
}: RiwayatClientProps) {
  const [filterType, setFilterType] = useState<FilterType>(initialFilter);
  const [page, setPage] = useState(initialPage);
  const [search, setSearch] = useState(initialSearch);
  const [transactions, setTransactions] = useState<Transaction[]>(
    initialTransactions,
  );
  const [totalCount, setTotalCount] = useState(initialTotalCount);
  const [isPending, startTransition] = useTransition();

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  useEffect(() => {
    async function load() {
      try {
        const [rows, count] = await Promise.all([
          getTransactionsAction(
            userId,
            range,
            PAGE_SIZE,
            (page - 1) * PAGE_SIZE,
          ),
          countTransactionsAction(
            userId,
            range,
            filterType === "all" ? undefined : filterType,
          ),
        ]);
        setTransactions(rows);
        setTotalCount(count);
      } catch {
        // Error handled by parent error boundary
      }
    }
    load();
  }, [userId, range, filterType, page]);

  const filteredSearch = transactions.filter((tx) => {
    const text = `${tx.merchant ?? ""} ${tx.description ?? ""}`.toLowerCase();
    return text.includes(search.toLowerCase());
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline-md text-headline-md text-on-surface">
            Riwayat Transaksi
          </h1>
          <p className="font-caption text-caption text-on-surface-variant">
            Semua transaksi yang telah dicatat dan dikonfirmasi
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface px-3 py-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-lowest transition-colors"
          >
            <Icon name="print" className="text-[18px]" />
            <span className="hidden sm:inline">Cetak</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="font-label-md text-label-md text-on-surface-variant">
            Filter:
          </span>
          {(["all", "income", "expense"] as FilterType[]).map((type) => {
            const label =
              type === "all"
                ? "Semua"
                : type === "income"
                  ? "Pemasukan"
                  : "Pengeluaran";
            return (
              <button
                key={type}
                onClick={() => {
                  setFilterType(type);
                  setPage(1);
                }}
                className={cn(
                  "px-3 py-1.5 rounded-lg font-label-md text-label-md transition-colors border",
                  type === "all"
                    ? "bg-primary-container text-on-primary border-primary"
                    : "bg-surface-container-lowest text-on-surface-variant border-outline-variant/40 hover:border-outline-variant/60",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
        <div className="relative flex-1 max-w-md">
          <Icon
            name="search"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant/60"
          />
          <input
            type="text"
            placeholder="Cari transaksi…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-lowest text-on-surface font-body-md text-body-md focus:border-primary focus:outline-none transition-colors"
          />
        </div>
      </div>

      {/* Transaction List */}
      <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface-container-low/50">
              <th className="px-4 py-3 font-label-md text-label-md text-on-surface-variant">
                Transaksi
              </th>
              <th className="px-4 py-3 font-label-md text-label-md text-on-surface-variant">
                Kategori
              </th>
              <th className="px-4 py-3 font-label-md text-label-md text-on-surface-variant">
                Waktu
              </th>
              <th className="px-4 py-3 font-label-md text-label-md text-on-surface-variant text-right">
                Nominal
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/40">
            {filteredSearch.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-fixed/40 text-primary">
                      <Icon name="receipt_long" className="text-[26px]" />
                    </div>
                    <p className="font-title-md text-title-md text-on-surface">
                      Belum ada transaksi
                    </p>
                    <p className="font-body-md text-body-md text-on-surface-variant max-w-sm">
                      Mulai catat lewat Telegram. Contoh:{" "}
                      <span className="font-medium">kopi 25rb</span>
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredSearch.map((transaction) => {
                const occurredAt = new Date(transaction.occurred_at);
                const categoryName =
                  (transaction as { category?: { name: string } | null })
                    ?.category?.name ?? "Lainnya";
                const isIncome = transaction.type === "income";
                return (
                  <tr
                    key={transaction.id}
                    className="hover:bg-surface-container-low/40 transition-colors"
                  >
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container-low text-primary">
                          <Icon
                            name={categoryIcon(categoryName)}
                            className="text-[20px]"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-label-lg text-label-lg text-on-surface truncate">
                            {transaction.merchant ??
                              transaction.description ??
                              "Transaksi"}
                          </p>
                          <p className="font-caption text-caption text-on-surface-variant">
                            {formatDayLabel(occurredAt)},{" "}
                            {formatTime(occurredAt)} WIB
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 font-label-md text-label-md border",
                          isIncome
                            ? "bg-primary-fixed/40 text-on-primary-fixed-variant border-primary-fixed/40"
                            : "bg-surface-container-low text-on-surface-variant border-outline-variant/40",
                        )}
                      >
                        {categoryName}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="font-body-md text-body-md text-on-surface-variant">
                        {formatDayLabel(occurredAt)}
                      </span>
                    </td>
                    <td className="px-4 py-4 font-title-md text-title-md tabular-nums text-right">
                      <span className={cn(isIncome ? "text-primary" : "text-tertiary")}>
                        {formatRupiahSigned(
                          isIncome ? transaction.amount : -transaction.amount,
                        )}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-4">
          <p className="font-caption text-caption text-on-surface-variant">
            Menampilkan {filteredSearch.length} dari {totalCount} transaksi
          </p>
          <div className="flex items-center gap-1">
            <button
              disabled={page === 1 || isPending}
              onClick={() => setPage(page - 1)}
              className="px-3 py-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-lowest text-on-surface-variant font-label-md text-label-md disabled:opacity-50 disabled:pointer-events-none transition-colors"
            >
              Sebelumnya
            </button>
            <button
              disabled={page === totalPages || isPending}
              onClick={() => setPage(page + 1)}
              className="px-3 py-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-lowest text-on-surface-variant font-label-md text-label-md disabled:opacity-50 disabled:pointer-events-none transition-colors"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

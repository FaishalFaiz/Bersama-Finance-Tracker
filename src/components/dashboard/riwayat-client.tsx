"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  countTransactionsAction,
  deleteTransactionAction,
  getTransactionsAction,
} from "@/actions/transactions";
import { AddTransactionButton } from "@/components/transactions/add-transaction-button";
import { TransactionFormModal } from "@/components/transactions/transaction-form-modal";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { Icon } from "@/components/ui/icon";
import { categoryIcon } from "@/lib/constants/categories";
import type { FormState } from "@/lib/form-state";
import { cn } from "@/lib/utils/cn";
import { formatDayLabel, formatRupiahSigned, formatTime } from "@/lib/utils/format";
import type { Category, Transaction, Wallet } from "@/types/database";

type FilterType = "all" | "income" | "expense";

interface RiwayatClientProps {
  initialTransactions: Transaction[];
  initialTotalCount: number;
  categories: Category[];
  wallets: Wallet[];
  userId: string;
  range: { start: string; end: string };
  initialPage?: number;
  initialFilter?: FilterType;
  initialSearch?: string;
}

const PAGE_SIZE = 20;

function transactionLabel(transaction: Transaction): string {
  return transaction.merchant ?? transaction.description ?? "Transaksi";
}

export function RiwayatClient({
  initialTransactions,
  initialTotalCount,
  categories,
  wallets,
  userId,
  range,
  initialPage = 1,
  initialFilter = "all",
  initialSearch = "",
}: RiwayatClientProps) {
  const router = useRouter();
  const [filterType, setFilterType] = useState<FilterType>(initialFilter);
  const [page, setPage] = useState(initialPage);
  const [search, setSearch] = useState(initialSearch);
  const [transactions, setTransactions] = useState<Transaction[]>(initialTransactions);
  const [totalCount, setTotalCount] = useState(initialTotalCount);
  const [refreshTick, setRefreshTick] = useState(0);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<Transaction | undefined>(undefined);
  const [deleting, setDeleting] = useState<Transaction | undefined>(undefined);

  const rangeStart = range.start;
  const rangeEnd = range.end;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const [rows, count] = await Promise.all([
          getTransactionsAction(
            userId,
            { start: rangeStart, end: rangeEnd },
            PAGE_SIZE,
            (page - 1) * PAGE_SIZE,
            filterType === "all" ? undefined : filterType,
          ),
          countTransactionsAction(
            userId,
            { start: rangeStart, end: rangeEnd },
            filterType === "all" ? undefined : filterType,
          ),
        ]);
        if (cancelled) return;
        if (page > 1 && rows.length === 0) {
          setPage(Math.max(1, Math.ceil(count / PAGE_SIZE)));
          return;
        }
        setTransactions(rows);
        setTotalCount(count);
      } catch {
        // Error handled by parent error boundary
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [userId, rangeStart, rangeEnd, filterType, page, refreshTick]);

  const reload = () => setRefreshTick((tick) => tick + 1);

  const handleCreated = () => {
    if (page !== 1) setPage(1);
    else reload();
  };

  const handleUpdated = () => {
    setEditing(undefined);
    reload();
    router.refresh();
  };

  const handleDelete = async (): Promise<FormState> => {
    if (!deleting) {
      return { status: "error", message: "Transaksi tidak ditemukan." };
    }
    const result = await deleteTransactionAction(deleting.id);
    if (result.status === "success") {
      reload();
      router.refresh();
    }
    return result;
  };

  const filteredSearch = transactions.filter((tx) => {
    const text = `${tx.merchant ?? ""} ${tx.description ?? ""}`.toLowerCase();
    return text.includes(search.toLowerCase());
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="font-headline-md text-headline-md text-on-surface">
            Riwayat Transaksi
          </h1>
          <p className="font-caption text-caption text-on-surface-variant">
            Semua transaksi yang telah dicatat dan dikonfirmasi
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AddTransactionButton
            categories={categories}
            wallets={wallets}
            onSaved={handleCreated}
          />
          <button
            type="button"
            onClick={() => window.print()}
            className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface border-outline-variant/40 bg-surface-container-lowest inline-flex items-center gap-1.5 rounded-lg border px-3 py-2.5 transition-colors"
          >
            <Icon name="print" className="text-[18px]" />
            <span className="hidden sm:inline">Cetak</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest flex flex-col justify-between gap-3 rounded-xl border p-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-label-md text-label-md text-on-surface-variant">
            Filter:
          </span>
          {(["all", "income", "expense"] as FilterType[]).map((type) => {
            const label =
              type === "all" ? "Semua" : type === "income" ? "Pemasukan" : "Pengeluaran";
            return (
              <button
                key={type}
                onClick={() => {
                  setFilterType(type);
                  setPage(1);
                }}
                className={cn(
                  "font-label-md text-label-md rounded-lg border px-3 py-1.5 transition-colors",
                  filterType === type
                    ? "bg-primary-container text-on-primary border-primary"
                    : "bg-surface-container-lowest text-on-surface-variant border-outline-variant/40 hover:border-outline-variant/60",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
        <div className="relative max-w-md flex-1">
          <Icon
            name="search"
            className="text-on-surface-variant/60 absolute top-1/2 left-3 -translate-y-1/2 text-[18px]"
          />
          <input
            type="text"
            placeholder="Cari transaksi…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border-outline-variant/40 bg-surface-container-lowest text-on-surface font-body-md text-body-md focus:border-primary w-full rounded-lg border py-1.5 pr-3 pl-9 transition-colors focus:outline-none"
          />
        </div>
      </div>

      {/* Transaction List */}
      <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest overflow-hidden rounded-xl border">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="bg-surface-container-low/50">
                <th className="font-label-md text-label-md text-on-surface-variant px-4 py-3">
                  Transaksi
                </th>
                <th className="font-label-md text-label-md text-on-surface-variant px-4 py-3">
                  Kategori
                </th>
                <th className="font-label-md text-label-md text-on-surface-variant px-4 py-3">
                  Waktu
                </th>
                <th className="font-label-md text-label-md text-on-surface-variant px-4 py-3 text-right">
                  Nominal
                </th>
                <th className="font-label-md text-label-md text-on-surface-variant px-4 py-3 text-right print:hidden">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-outline-variant/40 divide-y">
              {filteredSearch.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="bg-primary-fixed/40 text-primary flex h-14 w-14 items-center justify-center rounded-full">
                        <Icon name="receipt_long" className="text-[26px]" />
                      </div>
                      <p className="font-title-md text-title-md text-on-surface">
                        Belum ada transaksi
                      </p>
                      <p className="font-body-md text-body-md text-on-surface-variant max-w-sm">
                        Mulai catat lewat Telegram, atau klik{" "}
                        <span className="font-medium">Tambah Transaksi</span> di atas.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredSearch.map((transaction) => {
                  const occurredAt = new Date(transaction.occurred_at);
                  const categoryName =
                    (transaction as { category?: { name: string } | null })?.category
                      ?.name ?? "Lainnya";
                  const isIncome = transaction.type === "income";
                  const label = transactionLabel(transaction);
                  return (
                    <tr
                      key={transaction.id}
                      className="hover:bg-surface-container-low/40 group transition-colors"
                    >
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div className="bg-surface-container-low text-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
                            <Icon
                              name={categoryIcon(categoryName)}
                              className="text-[20px]"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-label-lg text-label-lg text-on-surface truncate">
                              {label}
                            </p>
                            <p className="font-caption text-caption text-on-surface-variant">
                              {formatDayLabel(occurredAt)}, {formatTime(occurredAt)} WIB
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={cn(
                            "font-label-md text-label-md rounded-full border px-2 py-0.5",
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
                      <td className="font-title-md text-title-md px-4 py-4 text-right tabular-nums">
                        <span className={cn(isIncome ? "text-primary" : "text-tertiary")}>
                          {formatRupiahSigned(
                            isIncome
                              ? Number(transaction.amount)
                              : -Number(transaction.amount),
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-4 print:hidden">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setEditing(transaction)}
                            className="text-on-surface-variant hover:bg-surface-container-low hover:text-primary flex h-8 w-8 items-center justify-center rounded-full transition-colors"
                            aria-label={`Ubah ${label}`}
                            title="Ubah"
                          >
                            <Icon name="edit" className="text-[18px]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleting(transaction)}
                            className="text-on-surface-variant hover:bg-error-container/40 hover:text-error flex h-8 w-8 items-center justify-center rounded-full transition-colors"
                            aria-label={`Hapus ${label}`}
                            title="Hapus"
                          >
                            <Icon name="delete" className="text-[18px]" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-4">
          <p className="font-caption text-caption text-on-surface-variant">
            Menampilkan {filteredSearch.length} dari {totalCount} transaksi
          </p>
          <div className="flex items-center gap-1">
            <button
              disabled={page === 1 || loading}
              onClick={() => setPage(page - 1)}
              className="font-label-md text-label-md text-on-surface-variant border-outline-variant/40 bg-surface-container-lowest rounded-lg border px-3 py-1.5 transition-colors disabled:pointer-events-none disabled:opacity-50"
            >
              Sebelumnya
            </button>
            <button
              disabled={page === totalPages || loading}
              onClick={() => setPage(page + 1)}
              className="font-label-md text-label-md text-on-surface-variant border-outline-variant/40 bg-surface-container-lowest rounded-lg border px-3 py-1.5 transition-colors disabled:pointer-events-none disabled:opacity-50"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}

      {editing && (
        <TransactionFormModal
          key={editing.id}
          open
          onClose={() => setEditing(undefined)}
          categories={categories}
          wallets={wallets}
          transaction={editing}
          onSaved={handleUpdated}
        />
      )}

      {deleting && (
        <ConfirmDeleteModal
          open
          title="Hapus Transaksi"
          description={`Hapus transaksi "${transactionLabel(deleting)}" sebesar ${formatRupiahSigned(
            deleting.type === "income"
              ? Number(deleting.amount)
              : -Number(deleting.amount),
          )}? Saldo dompet (jika ada) akan disesuaikan otomatis. Tindakan ini tidak bisa dibatalkan.`}
          onClose={() => setDeleting(undefined)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

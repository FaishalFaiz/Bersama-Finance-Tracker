"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TransactionFormModal } from "@/components/transactions/transaction-form-modal";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils/cn";
import type { Category, Wallet } from "@/types/database";

export function AddTransactionButton({
  categories,
  wallets,
  onSaved,
  className,
}: {
  categories: Category[];
  wallets: Wallet[];
  onSaved?: () => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const handleSaved = () => {
    onSaved?.();
    router.refresh();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-semibold whitespace-nowrap transition-all duration-200 active:scale-95",
          className,
        )}
      >
        <Icon name="add" className="text-[18px]" />
        <span>Tambah Transaksi</span>
      </button>

      <TransactionFormModal
        open={open}
        onClose={() => setOpen(false)}
        categories={categories}
        wallets={wallets}
        onSaved={handleSaved}
      />
    </>
  );
}

"use client";

import { useActionState, useEffect, useState } from "react";
import { createTransactionAction, updateTransactionAction } from "@/actions/transactions";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/form-state";
import { cn } from "@/lib/utils/cn";
import { wibDateTimeInputValue } from "@/lib/utils/datetime";
import { formatRupiah } from "@/lib/utils/format";
import type { Category, Transaction, TransactionType, Wallet } from "@/types/database";

const selectClass =
  "border-outline-variant/60 bg-surface-container-lowest font-body-md text-body-md text-on-surface focus:border-primary-container focus:ring-primary-container/10 w-full rounded-xl border px-4 py-3 shadow-sm transition-colors focus:ring-4 focus:outline-none";

function TransactionForm({
  categories,
  wallets,
  transaction,
  onDone,
}: {
  categories: Category[];
  wallets: Wallet[];
  transaction?: Transaction;
  onDone: () => void;
}) {
  const action = transaction ? updateTransactionAction : createTransactionAction;
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const [type, setType] = useState<TransactionType>(transaction?.type ?? "expense");
  const initialCategoryId =
    transaction?.category_id &&
    categories.some(
      (category) =>
        category.id === transaction.category_id &&
        category.type === (transaction.type ?? "expense"),
    )
      ? transaction.category_id
      : "";
  const [categoryId, setCategoryId] = useState(initialCategoryId);

  useEffect(() => {
    if (state.status === "success") onDone();
  }, [state.status, onDone]);

  const categoriesForType = categories.filter((category) => category.type === type);

  const changeType = (nextType: TransactionType) => {
    setType(nextType);
    const stillValid = categories.some(
      (category) => category.id === categoryId && category.type === nextType,
    );
    if (!stillValid) setCategoryId("");
  };

  const initialWalletId =
    transaction?.wallet_id &&
    wallets.some((wallet) => wallet.id === transaction.wallet_id)
      ? transaction.wallet_id
      : "";
  const occurredAtDefault = wibDateTimeInputValue(
    transaction ? new Date(transaction.occurred_at) : new Date(),
  );

  return (
    <form action={formAction} className="space-y-4">
      {transaction && <input type="hidden" name="id" value={transaction.id} />}
      <input type="hidden" name="type" value={type} />

      {state.status === "error" && state.message && (
        <p className="bg-error-container/40 text-on-error-container font-caption text-caption rounded-lg px-3 py-2">
          {state.message}
        </p>
      )}

      <div className="space-y-1.5">
        <span className="font-label-lg text-label-lg text-on-surface">
          Tipe transaksi
        </span>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { value: "expense", label: "Pengeluaran", icon: "arrow_upward" },
              { value: "income", label: "Pemasukan", icon: "arrow_downward" },
            ] as const
          ).map((option) => {
            const selected = type === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => changeType(option.value)}
                className={cn(
                  "font-label-lg text-label-lg inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2.5 transition-colors",
                  selected
                    ? option.value === "income"
                      ? "border-primary/40 bg-primary-fixed/50 text-on-primary-fixed-variant"
                      : "border-tertiary/40 bg-tertiary-fixed/60 text-on-tertiary-fixed-variant"
                    : "border-outline-variant/60 bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low",
                )}
              >
                <Icon name={option.icon} className="text-[18px]" />
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>
        {state.fieldErrors?.type && (
          <p className="font-caption text-caption text-error">
            {state.fieldErrors.type[0]}
          </p>
        )}
      </div>

      <Field
        label="Nominal"
        name="amount"
        placeholder="Mis. 25000, 25rb, atau 25.000"
        defaultValue={transaction ? String(transaction.amount) : ""}
        icon="payments"
        inputMode="numeric"
        error={state.fieldErrors?.amount}
        hint="Bisa tulis angka biasa atau singkatan seperti 25rb / 2jt."
        required
      />

      <div className="space-y-1.5">
        <label
          htmlFor="transaction-category"
          className="font-label-lg text-label-lg text-on-surface"
        >
          Kategori (opsional)
        </label>
        <select
          id="transaction-category"
          name="categoryId"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
          className={selectClass}
        >
          <option value="">Tanpa kategori</option>
          {categoriesForType.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        {state.fieldErrors?.categoryId && (
          <p className="font-caption text-caption text-error">
            {state.fieldErrors.categoryId[0]}
          </p>
        )}
        {categoriesForType.length === 0 && (
          <p className="font-caption text-caption text-on-surface-variant">
            Belum ada kategori {type === "income" ? "pemasukan" : "pengeluaran"}.
            Transaksi tetap bisa disimpan tanpa kategori, atau tambahkan kategori di
            halaman Dompet &amp; Kategori.
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="transaction-wallet"
          className="font-label-lg text-label-lg text-on-surface"
        >
          Dompet (opsional)
        </label>
        <select
          id="transaction-wallet"
          name="walletId"
          defaultValue={initialWalletId}
          className={selectClass}
        >
          <option value="">Tanpa dompet (saldo utama)</option>
          {wallets.map((wallet) => (
            <option key={wallet.id} value={wallet.id}>
              {wallet.name} — {formatRupiah(Number(wallet.balance))}
            </option>
          ))}
        </select>
        {state.fieldErrors?.walletId && (
          <p className="font-caption text-caption text-error">
            {state.fieldErrors.walletId[0]}
          </p>
        )}
        <p className="font-caption text-caption text-on-surface-variant">
          {wallets.length > 0
            ? "Jika dompet dipilih, saldo dompet menyesuaikan otomatis."
            : "Belum ada dompet. Transaksi akan memakai saldo utama."}
        </p>
      </div>

      <Field
        label="Tanggal & waktu (WIB)"
        name="occurredAt"
        type="datetime-local"
        defaultValue={occurredAtDefault}
        error={state.fieldErrors?.occurredAt}
        hint="Mengikuti zona waktu WIB (Asia/Jakarta)."
        className="tabular-nums"
        required
      />

      <Field
        label="Merchant / Toko (opsional)"
        name="merchant"
        placeholder="Mis. Kopi Kenangan"
        defaultValue={transaction?.merchant ?? ""}
        icon="storefront"
        maxLength={120}
        error={state.fieldErrors?.merchant}
      />

      <Field
        label="Catatan (opsional)"
        name="description"
        placeholder="Mis. Kopi pagi sebelum kerja"
        defaultValue={transaction?.description ?? ""}
        icon="notes"
        maxLength={280}
        error={state.fieldErrors?.description}
      />

      <SubmitButton pending={pending} icon={transaction ? "save" : "add"}>
        {transaction ? "Simpan Perubahan" : "Tambah Transaksi"}
      </SubmitButton>
    </form>
  );
}

export function TransactionFormModal({
  open,
  onClose,
  categories,
  wallets,
  transaction,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  wallets: Wallet[];
  transaction?: Transaction;
  onSaved?: () => void;
}) {
  const handleDone = () => {
    onSaved?.();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={transaction ? "Ubah Transaksi" : "Tambah Transaksi"}
    >
      <TransactionForm
        key={transaction?.id ?? "new"}
        categories={categories}
        wallets={wallets}
        transaction={transaction}
        onDone={handleDone}
      />
    </Modal>
  );
}

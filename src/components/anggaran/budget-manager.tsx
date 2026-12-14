"use client";

import { useActionState, useEffect, useState } from "react";
import {
  deleteBudgetAction,
  saveBudgetAction,
  updateBudgetAction,
} from "@/actions/budgets";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { NEW_CATEGORY } from "@/lib/constants/categories";
import { initialFormState } from "@/lib/form-state";
import { findExpenseCategory, parseBudgetIntent } from "@/lib/parsers/budget";
import { cn } from "@/lib/utils/cn";
import { formatRupiah, formatRupiahBalance } from "@/lib/utils/format";
import type { Category } from "@/types/database";

export interface BudgetItem {
  id: string;
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  amount: number;
  spent: number;
  remaining: number;
  percent: number;
  overBudget: boolean;
  periodStart: string;
  periodEnd: string;
}

interface BudgetPrefill {
  amountText: string;
  categoryId: string;
  newCategoryName?: string;
}

function BudgetCreateForm({
  categories,
  prefill,
  onDone,
}: {
  categories: Category[];
  prefill?: BudgetPrefill;
  onDone: () => void;
}) {
  const [state, formAction, pending] = useActionState(
    saveBudgetAction,
    initialFormState,
  );
  const [categoryId, setCategoryId] = useState(
    prefill?.categoryId ?? categories[0]?.id ?? NEW_CATEGORY,
  );

  useEffect(() => {
    if (state.status === "success") onDone();
  }, [state.status, onDone]);

  return (
    <form action={formAction} className="space-y-4">
      {state.status === "error" && state.message && (
        <p className="bg-error-container/40 text-on-error-container rounded-lg px-3 py-2 font-caption text-caption">
          {state.message}
        </p>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="budget-category"
          className="font-label-lg text-label-lg text-on-surface"
        >
          Kategori
        </label>
        <select
          id="budget-category"
          name="categoryId"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
          className="border-outline-variant/60 bg-surface-container-lowest font-body-md text-body-md text-on-surface focus:border-primary-container focus:ring-primary-container/10 w-full rounded-xl border px-4 py-3 shadow-sm transition-colors focus:ring-4 focus:outline-none"
        >
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
          <option value={NEW_CATEGORY}>+ Buat kategori baru…</option>
        </select>
        {state.fieldErrors?.categoryId && (
          <p className="font-caption text-caption text-error">
            {state.fieldErrors.categoryId[0]}
          </p>
        )}
      </div>

      {categoryId === NEW_CATEGORY && (
        <Field
          label="Nama kategori baru"
          name="newCategoryName"
          placeholder="Mis. Persiapan Nikah"
          defaultValue={prefill?.newCategoryName ?? ""}
          icon="sell"
          error={state.fieldErrors?.newCategoryName}
          maxLength={40}
          required
        />
      )}

      <Field
        label="Nominal anggaran"
        name="amount"
        placeholder="Mis. 2000000 atau 2jt"
        defaultValue={prefill?.amountText ?? ""}
        icon="payments"
        inputMode="numeric"
        error={state.fieldErrors?.amount}
        hint="Berlaku untuk bulan ini."
        required
      />

      <SubmitButton pending={pending} icon="add">
        Simpan Anggaran
      </SubmitButton>
    </form>
  );
}

function BudgetEditForm({
  item,
  onDone,
}: {
  item: BudgetItem;
  onDone: () => void;
}) {
  const [state, formAction, pending] = useActionState(
    updateBudgetAction,
    initialFormState,
  );

  useEffect(() => {
    if (state.status === "success") onDone();
  }, [state.status, onDone]);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="id" value={item.id} />

      {state.status === "error" && state.message && (
        <p className="bg-error-container/40 text-on-error-container rounded-lg px-3 py-2 font-caption text-caption">
          {state.message}
        </p>
      )}

      <div className="bg-surface-container-low rounded-lg px-4 py-3">
        <p className="font-caption text-caption text-on-surface-variant">
          Kategori
        </p>
        <p className="font-label-lg text-label-lg text-on-surface">
          {item.categoryName}
        </p>
      </div>

      <Field
        label="Nominal anggaran"
        name="amount"
        placeholder="Mis. 2000000 atau 2jt"
        defaultValue={String(item.amount)}
        icon="payments"
        inputMode="numeric"
        error={state.fieldErrors?.amount}
        hint="Mengubah nominal untuk periode bulan ini."
        required
      />

      <SubmitButton pending={pending} icon="save">
        Simpan Perubahan
      </SubmitButton>
    </form>
  );
}

export function BudgetManager({
  items,
  categories,
  totalBudget,
  totalSpent,
  periodLabel,
}: {
  items: BudgetItem[];
  categories: Category[];
  totalBudget: number;
  totalSpent: number;
  periodLabel: string;
}) {
  const expenseCategories = categories.filter((c) => c.type === "expense");
  const budgetedCategoryIds = new Set(items.map((item) => item.categoryId));
  const unbudgeted = expenseCategories.filter(
    (category) => !budgetedCategoryIds.has(category.id),
  );

  const [formOpen, setFormOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [prefill, setPrefill] = useState<BudgetPrefill | undefined>(undefined);
  const [editing, setEditing] = useState<BudgetItem | undefined>(undefined);
  const [deleting, setDeleting] = useState<BudgetItem | undefined>(undefined);

  const [intent, setIntent] = useState("");
  const [intentError, setIntentError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{
    amount: number;
    label: string;
    category: Category | null;
  } | null>(null);

  const openCreate = (next?: BudgetPrefill) => {
    setEditing(undefined);
    setPrefill(next);
    setFormKey((key) => key + 1);
    setFormOpen(true);
  };

  const openEdit = (item: BudgetItem) => {
    setEditing(item);
    setPrefill(undefined);
    setFormKey((key) => key + 1);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(undefined);
    setPrefill(undefined);
  };

  const analyzeIntent = () => {
    setIntentError(null);
    const { amount, label } = parseBudgetIntent(intent);

    if (amount === null) {
      setPreview(null);
      setIntentError(
        "Nominal tidak ditemukan. Contoh: “masukin 2 juta buat persiapan nikah”.",
      );
      return;
    }

    const category = findExpenseCategory(expenseCategories, label);
    setPreview({ amount, label, category });
  };

  const confirmPreview = () => {
    if (!preview) return;
    openCreate({
      amountText: String(preview.amount),
      categoryId: preview.category?.id ?? NEW_CATEGORY,
      newCategoryName: preview.category ? undefined : preview.label,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="font-headline-md text-headline-md text-on-surface">
            Anggaran
          </h1>
          <p className="font-caption text-caption text-on-surface-variant">
            Atur batasan pengeluaran per kategori setiap bulannya
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreate()}
          className="bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-semibold transition-colors"
        >
          <Icon name="add" className="text-[18px]" />
          <span>Tambah Anggaran</span>
        </button>
      </div>

      {/* Natural-language budget input */}
      <section className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
        <h2 className="font-title-md text-title-md text-on-surface mb-1">
          Anggaran cepat
        </h2>
        <p className="font-caption text-caption text-on-surface-variant mb-3">
          Tulis kebutuhanmu, sistem akan membaca nominal dan kategorinya.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={intent}
            onChange={(event) => {
              setIntent(event.target.value);
              setPreview(null);
              setIntentError(null);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                analyzeIntent();
              }
            }}
            placeholder="Mis. masukin 2 juta buat persiapan nikah"
            className="border-outline-variant/60 bg-surface-container-lowest font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:ring-primary-container/10 w-full rounded-xl border px-4 py-3 shadow-sm transition-colors focus:ring-4 focus:outline-none"
          />
          <button
            type="button"
            onClick={analyzeIntent}
            className="border-outline-variant/50 bg-surface-container-low font-label-md text-label-md text-on-surface hover:bg-surface-container-lowest shrink-0 rounded-xl border px-4 py-3 transition-colors"
          >
            Analisa
          </button>
        </div>

        {intentError && (
          <p className="font-caption text-caption text-error mt-2">{intentError}</p>
        )}

        {preview && (
          <div className="bg-surface-container-low mt-4 rounded-xl p-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="font-label-lg text-label-lg text-on-surface">
                  {formatRupiah(preview.amount)}
                  {preview.category
                    ? ` untuk ${preview.category.name}`
                    : preview.label
                      ? ` untuk kategori baru “${preview.label}”`
                      : ""}
                </p>
                <p className="font-caption text-caption text-on-surface-variant mt-0.5">
                  {preview.category
                    ? "Kategori sudah ada. Anggaran akan ditambahkan/diperbarui untuk bulan ini."
                    : "Kategori belum ada. Kamu bisa membuat kategori baru sekaligus anggarannya."}
                </p>
              </div>
              <button
                type="button"
                onClick={confirmPreview}
                className="bg-primary-container font-label-md text-label-md text-on-primary hover:bg-primary inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 font-semibold transition-colors"
              >
                <Icon
                  name={preview.category ? "add" : "create_new_folder"}
                  className="text-[16px]"
                />
                <span>
                  {preview.category ? "Buat Anggaran" : "Buat Kategori + Anggaran"}
                </span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-gutter md:grid-cols-2">
        <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
          <p className="font-caption text-caption text-on-surface-variant">
            Total Anggaran · {periodLabel}
          </p>
          <p className="font-headline-lg text-headline-lg text-on-surface tabular-nums tracking-tight">
            {formatRupiah(totalBudget)}
          </p>
        </div>
        <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
          <p className="font-caption text-caption text-on-surface-variant">
            Terpakai Bulan Ini
          </p>
          <p
            className={cn(
              "font-headline-lg text-headline-lg tabular-nums tracking-tight",
              totalSpent > totalBudget ? "text-tertiary" : "text-primary",
            )}
          >
            {formatRupiah(totalSpent)}
          </p>
        </div>
      </div>

      {/* Budget List */}
      <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest overflow-hidden rounded-xl border">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-surface-container-low/50">
              <th className="font-label-md text-label-md text-on-surface-variant px-4 py-3">
                Kategori
              </th>
              <th className="font-label-md text-label-md text-on-surface-variant px-4 py-3 text-right">
                Anggaran
              </th>
              <th className="font-label-md text-label-md text-on-surface-variant px-4 py-3 text-right">
                Terpakai
              </th>
              <th className="font-label-md text-label-md text-on-surface-variant px-4 py-3 text-right">
                Sisa
              </th>
              <th className="font-label-md text-label-md text-on-surface-variant px-4 py-3 text-right">
                %
              </th>
              <th className="font-label-md text-label-md text-on-surface-variant px-4 py-3 text-right">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody className="divide-outline-variant/40 divide-y">
            {items.length > 0 ? (
              items.map((item) => (
                <tr
                  key={item.id}
                  className="group hover:bg-surface-container-low/40 transition-colors"
                >
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-surface-container-low text-primary flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
                        <Icon name={item.categoryIcon} className="text-[16px]" />
                      </div>
                      <span className="font-label-lg text-label-md text-on-surface truncate">
                        {item.categoryName}
                      </span>
                    </div>
                  </td>
                  <td className="font-label-md text-label-md text-on-surface px-4 py-4 text-right tabular-nums">
                    {formatRupiah(item.amount)}
                  </td>
                  <td className="font-label-md text-label-md px-4 py-4 text-right tabular-nums">
                    {formatRupiah(item.spent)}
                  </td>
                  <td className="font-label-md text-label-md px-4 py-4 text-right tabular-nums">
                    {formatRupiahBalance(item.remaining)}
                  </td>
                  <td className="px-4 py-4 text-right">
                    <span
                      className={cn(
                        "font-label-md text-label-md tabular-nums",
                        item.overBudget ? "text-tertiary" : "text-primary",
                      )}
                    >
                      {Math.round(item.percent)}%
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center justify-end gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="text-on-surface-variant hover:bg-surface-container-low hover:text-primary flex h-7 w-7 items-center justify-center rounded-full transition-colors"
                        aria-label={`Ubah anggaran ${item.categoryName}`}
                      >
                        <Icon name="edit" className="text-[16px]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(item)}
                        className="text-on-surface-variant hover:bg-error-container/40 hover:text-error flex h-7 w-7 items-center justify-center rounded-full transition-colors"
                        aria-label={`Hapus anggaran ${item.categoryName}`}
                      >
                        <Icon name="delete" className="text-[16px]" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <div className="bg-primary-fixed/40 text-primary flex h-14 w-14 items-center justify-center rounded-full">
                      <Icon name="tune" className="text-[26px]" />
                    </div>
                    <p className="font-title-md text-title-md text-on-surface">
                      Belum ada anggaran
                    </p>
                    <p className="font-body-md text-body-md text-on-surface-variant max-w-sm">
                      Tambah anggaran untuk mulai memantau pengeluaran per
                      kategori.
                    </p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Categories without budget */}
      {unbudgeted.length > 0 && (
        <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
          <h2 className="font-title-md text-title-md text-on-surface mb-1">
            Kategori Belum Punya Anggaran
          </h2>
          <p className="font-caption text-caption text-on-surface-variant">
            Klik kategori untuk langsung membuat anggarannya.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {unbudgeted.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() =>
                  openCreate({
                    amountText: "",
                    categoryId: category.id,
                  })
                }
                className="border-outline-variant/40 bg-surface-container-lowest text-on-surface-variant font-label-md text-label-md hover:bg-surface-container-low hover:text-primary rounded-lg border px-3 py-1.5 transition-colors"
              >
                + {category.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? "Ubah Anggaran" : "Tambah Anggaran"}
      >
        {editing ? (
          <BudgetEditForm key={formKey} item={editing} onDone={closeForm} />
        ) : (
          <BudgetCreateForm
            key={formKey}
            categories={expenseCategories}
            prefill={prefill}
            onDone={closeForm}
          />
        )}
      </Modal>

      {deleting && (
        <ConfirmDeleteModal
          open
          title="Hapus Anggaran"
          description={`Hapus anggaran untuk "${deleting.categoryName}"? Transaksi tetap tersimpan, hanya batas anggarannya yang dihapus.`}
          onClose={() => setDeleting(undefined)}
          onConfirm={() => deleteBudgetAction(deleting.id)}
        />
      )}
    </div>
  );
}

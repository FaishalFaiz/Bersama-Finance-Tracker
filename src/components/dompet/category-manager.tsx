"use client";

import { useActionState, useEffect, useState } from "react";
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from "@/actions/categories";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { categoryIcon } from "@/lib/constants/categories";
import { initialFormState } from "@/lib/form-state";
import { formatRupiah } from "@/lib/utils/format";
import type { Category, TransactionType } from "@/types/database";

function CategoryForm({
  category,
  onDone,
}: {
  category?: Category;
  onDone: () => void;
}) {
  const action = category ? updateCategoryAction : createCategoryAction;
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const [type, setType] = useState<TransactionType>(category?.type ?? "expense");

  useEffect(() => {
    if (state.status === "success") onDone();
  }, [state.status, onDone]);

  return (
    <form action={formAction} className="space-y-4">
      {category && <input type="hidden" name="id" value={category.id} />}

      {state.status === "error" && state.message && (
        <p className="bg-error-container/40 text-on-error-container rounded-lg px-3 py-2 font-caption text-caption">
          {state.message}
        </p>
      )}

      <Field
        label="Nama kategori"
        name="name"
        placeholder="Mis. Persiapan Nikah"
        defaultValue={category?.name ?? ""}
        icon="sell"
        error={state.fieldErrors?.name}
        maxLength={40}
        required
      />

      <div className="space-y-1.5">
        <label
          htmlFor="category-type"
          className="font-label-lg text-label-lg text-on-surface"
        >
          Tipe
        </label>
        <select
          id="category-type"
          name="type"
          value={type}
          onChange={(event) => setType(event.target.value as TransactionType)}
          className="border-outline-variant/60 bg-surface-container-lowest font-body-md text-body-md text-on-surface focus:border-primary-container focus:ring-primary-container/10 w-full rounded-xl border px-4 py-3 shadow-sm transition-colors focus:ring-4 focus:outline-none"
        >
          <option value="expense">Pengeluaran</option>
          <option value="income">Pemasukan</option>
        </select>
        {state.fieldErrors?.type && (
          <p className="font-caption text-caption text-error">
            {state.fieldErrors.type[0]}
          </p>
        )}
      </div>

      <p className="font-caption text-caption text-on-surface-variant">
        Ikon dipilih otomatis dari nama kategori. Kategori baru bisa langsung
        dipakai untuk mencatat transaksi dan anggaran.
      </p>

      <SubmitButton pending={pending} icon={category ? "save" : "add"}>
        {category ? "Simpan Perubahan" : "Tambah Kategori"}
      </SubmitButton>
    </form>
  );
}

function CategoryItem({
  category,
  spent,
  totalExpense,
  onEdit,
  onDelete,
}: {
  category: Category;
  spent: number;
  totalExpense: number;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const percent = totalExpense > 0 ? (spent / totalExpense) * 100 : 0;

  return (
    <div className="group space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-container-low text-primary">
            <Icon name={categoryIcon(category.name)} className="text-[16px]" />
          </div>
          <span className="font-label-md text-label-md text-on-surface truncate">
            {category.name}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="font-label-md text-label-md text-on-surface-variant tabular-nums">
            {formatRupiah(spent)}
          </span>
          <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
            <button
              type="button"
              onClick={onEdit}
              className="text-on-surface-variant hover:bg-surface-container-low hover:text-primary flex h-6 w-6 items-center justify-center rounded-full transition-colors"
              aria-label={`Ubah ${category.name}`}
            >
              <Icon name="edit" className="text-[14px]" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="text-on-surface-variant hover:bg-error-container/40 hover:text-error flex h-6 w-6 items-center justify-center rounded-full transition-colors"
              aria-label={`Hapus ${category.name}`}
            >
              <Icon name="delete" className="text-[14px]" />
            </button>
          </div>
        </div>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-low">
        <div
          className="h-full rounded-full bg-primary-container transition-all duration-500"
          style={{ width: `${Math.min(percent, 100)}%` }}
        />
      </div>
    </div>
  );
}

export function CategoryManager({
  categories,
  spentByCategory,
  totalExpense,
}: {
  categories: Category[];
  spentByCategory: Record<string, number>;
  totalExpense: number;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | undefined>(undefined);
  const [deleting, setDeleting] = useState<Category | undefined>(undefined);
  const [formKey, setFormKey] = useState(0);

  const expenseCategories = categories.filter((c) => c.type === "expense");
  const incomeCategories = categories.filter((c) => c.type === "income");

  const openCreate = () => {
    setEditing(undefined);
    setFormKey((key) => key + 1);
    setFormOpen(true);
  };

  const openEdit = (category: Category) => {
    setEditing(category);
    setFormKey((key) => key + 1);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(undefined);
  };

  return (
    <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="font-title-md text-title-md text-on-surface">
          Kategori Pengeluaran
        </h2>
        <button
          type="button"
          onClick={openCreate}
          className="text-on-surface-variant hover:bg-surface-container-low hover:text-primary inline-flex items-center gap-1 rounded-lg px-2 py-1 font-label-md text-label-md transition-colors"
        >
          <Icon name="add" className="text-[16px]" />
          <span>Tambah</span>
        </button>
      </div>

      <div className="space-y-3">
        {expenseCategories.length > 0 ? (
          expenseCategories.map((category) => (
            <CategoryItem
              key={category.id}
              category={category}
              spent={spentByCategory[category.id] ?? 0}
              totalExpense={totalExpense}
              onEdit={() => openEdit(category)}
              onDelete={() => setDeleting(category)}
            />
          ))
        ) : (
          <p className="font-body-md text-body-md text-on-surface-variant py-4 text-center">
            Belum ada kategori pengeluaran.
          </p>
        )}
      </div>

      {incomeCategories.length > 0 && (
        <div className="border-outline-variant/40 mt-5 border-t pt-4">
          <p className="font-caption text-caption text-on-surface-variant mb-2">
            Kategori pemasukan
          </p>
          <div className="flex flex-wrap gap-2">
            {incomeCategories.map((category) => (
              <div
                key={category.id}
                className="group bg-surface-container-low flex items-center gap-1.5 rounded-lg py-1 pr-1 pl-2.5"
              >
                <span className="font-label-md text-label-md text-on-surface">
                  {category.name}
                </span>
                <button
                  type="button"
                  onClick={() => openEdit(category)}
                  className="text-on-surface-variant hover:text-primary flex h-6 w-6 items-center justify-center rounded-full transition-colors"
                  aria-label={`Ubah ${category.name}`}
                >
                  <Icon name="edit" className="text-[14px]" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(category)}
                  className="text-on-surface-variant hover:text-error flex h-6 w-6 items-center justify-center rounded-full transition-colors"
                  aria-label={`Hapus ${category.name}`}
                >
                  <Icon name="delete" className="text-[14px]" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? "Ubah Kategori" : "Tambah Kategori"}
      >
        <CategoryForm key={formKey} category={editing} onDone={closeForm} />
      </Modal>

      {deleting && (
        <ConfirmDeleteModal
          open
          title="Hapus Kategori"
          description={`Hapus kategori "${deleting.name}"? Transaksi lama tidak ikut terhapus, tetapi kehilangan kategori. Anggaran untuk kategori ini ikut terhapus.`}
          onClose={() => setDeleting(undefined)}
          onConfirm={() => deleteCategoryAction(deleting.id)}
        />
      )}
    </div>
  );
}

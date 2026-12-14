"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { NEW_CATEGORY } from "@/lib/constants/categories";
import type { FormState } from "@/lib/form-state";
import { findAmount } from "@/lib/parsers/amount";
import { createClient } from "@/lib/supabase/server";
import { wibParts } from "@/lib/utils/datetime";

const createSchema = z.object({
  amountText: z.string().trim().min(1, "Nominal anggaran wajib diisi"),
  categoryId: z.string().trim().min(1, "Pilih kategori"),
  newCategoryName: z.string().trim().max(40).optional(),
});

const updateSchema = z.object({
  id: z.string().uuid(),
  amountText: z.string().trim().min(1, "Nominal anggaran wajib diisi"),
});

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** First and last day of the current WIB month, as date strings. */
function currentBudgetPeriod(date = new Date()): {
  start: string;
  end: string;
} {
  const { year, month } = wibParts(date);
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const monthKey = `${year}-${pad(month + 1)}`;
  return {
    start: `${monthKey}-01`,
    end: `${monthKey}-${pad(lastDay)}`,
  };
}

function parseAmountText(value: string): number | null {
  const match = findAmount(value);
  return match ? match.amount : null;
}

function revalidateAll() {
  revalidatePath("/anggaran");
  revalidatePath("/dompet");
  revalidatePath("/dashboard");
}

async function currentUserId(): Promise<string | null> {
  const user = await getCurrentUser();
  return user?.id ?? null;
}

export async function saveBudgetAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = createSchema.safeParse({
    amountText: formData.get("amount"),
    categoryId: formData.get("categoryId"),
    newCategoryName: formData.get("newCategoryName") ?? undefined,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Periksa kembali data anggaran.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const amount = parseAmountText(parsed.data.amountText);
  if (amount === null) {
    return {
      status: "error",
      message: "Nominal tidak valid. Contoh: 2000000 atau 2jt.",
      fieldErrors: { amount: ["Nominal tidak valid"] },
    };
  }

  const userId = await currentUserId();
  if (!userId) return { status: "error", message: "Sesi Anda sudah berakhir." };

  const supabase = await createClient();
  let categoryId = parsed.data.categoryId;

  if (categoryId === NEW_CATEGORY) {
    const name = parsed.data.newCategoryName?.trim();
    if (!name) {
      return {
        status: "error",
        message: "Nama kategori baru wajib diisi.",
        fieldErrors: { newCategoryName: ["Nama kategori wajib diisi"] },
      };
    }

    const { data: existing } = await supabase
      .from("categories")
      .select("id")
      .eq("user_id", userId)
      .eq("type", "expense")
      .ilike("name", name)
      .maybeSingle();

    if (existing) {
      categoryId = existing.id;
    } else {
      const { data: created, error: createError } = await supabase
        .from("categories")
        .insert({
          user_id: userId,
          name,
          type: "expense",
          icon: "category",
        })
        .select("id")
        .single();

      if (createError || !created) {
        return { status: "error", message: "Gagal membuat kategori baru." };
      }
      categoryId = created.id;
    }
  } else {
    const { data: category } = await supabase
      .from("categories")
      .select("id, type")
      .eq("id", categoryId)
      .eq("user_id", userId)
      .maybeSingle();

    if (!category) {
      return { status: "error", message: "Kategori tidak ditemukan." };
    }
    if (category.type !== "expense") {
      return {
        status: "error",
        message: "Anggaran hanya bisa dipasang pada kategori pengeluaran.",
      };
    }
  }

  const period = currentBudgetPeriod();
  const { error } = await supabase.from("budgets").upsert(
    {
      user_id: userId,
      category_id: categoryId,
      amount,
      period_start: period.start,
      period_end: period.end,
    },
    { onConflict: "user_id,category_id,period_start" },
  );

  if (error) {
    return { status: "error", message: "Gagal menyimpan anggaran. Coba lagi." };
  }

  revalidateAll();
  return { status: "success", message: "Anggaran disimpan." };
}

export async function updateBudgetAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = updateSchema.safeParse({
    id: formData.get("id"),
    amountText: formData.get("amount"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Periksa kembali nominal anggaran.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const amount = parseAmountText(parsed.data.amountText);
  if (amount === null) {
    return {
      status: "error",
      message: "Nominal tidak valid. Contoh: 2000000 atau 2jt.",
      fieldErrors: { amount: ["Nominal tidak valid"] },
    };
  }

  const userId = await currentUserId();
  if (!userId) return { status: "error", message: "Sesi Anda sudah berakhir." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("budgets")
    .update({ amount })
    .eq("id", parsed.data.id)
    .eq("user_id", userId);

  if (error) {
    return { status: "error", message: "Gagal memperbarui anggaran." };
  }

  revalidateAll();
  return { status: "success", message: "Anggaran diperbarui." };
}

export async function deleteBudgetAction(id: string): Promise<FormState> {
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) {
    return { status: "error", message: "Anggaran tidak valid." };
  }

  const userId = await currentUserId();
  if (!userId) return { status: "error", message: "Sesi Anda sudah berakhir." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("budgets")
    .delete()
    .eq("id", parsed.data)
    .eq("user_id", userId);

  if (error) {
    return { status: "error", message: "Gagal menghapus anggaran." };
  }

  revalidateAll();
  return { status: "success", message: "Anggaran dihapus." };
}

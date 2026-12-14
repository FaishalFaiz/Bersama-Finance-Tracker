"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { CATEGORY_ICONS } from "@/lib/constants/categories";
import type { FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";

const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama kategori wajib diisi")
    .max(40, "Nama maksimal 40 karakter"),
  type: z.enum(["expense", "income"]),
});

const updateSchema = categorySchema.extend({ id: z.string().uuid() });

function fieldErrorsOf(error: z.ZodError): Record<string, string[] | undefined> {
  return z.flattenError(error).fieldErrors;
}

async function currentUserId(): Promise<string | null> {
  const user = await getCurrentUser();
  return user?.id ?? null;
}

function revalidateAll() {
  revalidatePath("/dompet");
  revalidatePath("/anggaran");
  revalidatePath("/dashboard");
  revalidatePath("/riwayat");
}

export async function createCategoryAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Periksa kembali data kategori.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }

  const userId = await currentUserId();
  if (!userId) return { status: "error", message: "Sesi Anda sudah berakhir." };

  const supabase = await createClient();
  const { error } = await supabase.from("categories").insert({
    user_id: userId,
    name: parsed.data.name,
    type: parsed.data.type,
    icon: CATEGORY_ICONS[parsed.data.name] ?? "category",
  });

  if (error) {
    if (error.code === "23505") {
      return {
        status: "error",
        message: "Kategori dengan nama dan tipe itu sudah ada.",
      };
    }
    return { status: "error", message: "Gagal menyimpan kategori. Coba lagi." };
  }

  revalidateAll();
  return { status: "success", message: "Kategori ditambahkan." };
}

export async function updateCategoryAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = updateSchema.safeParse({
    id: formData.get("id"),
    name: formData.get("name"),
    type: formData.get("type"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Periksa kembali data kategori.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }

  const userId = await currentUserId();
  if (!userId) return { status: "error", message: "Sesi Anda sudah berakhir." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("categories")
    .update({
      name: parsed.data.name,
      type: parsed.data.type,
      icon: CATEGORY_ICONS[parsed.data.name] ?? "category",
    })
    .eq("id", parsed.data.id)
    .eq("user_id", userId);

  if (error) {
    if (error.code === "23505") {
      return {
        status: "error",
        message: "Kategori dengan nama dan tipe itu sudah ada.",
      };
    }
    return { status: "error", message: "Gagal memperbarui kategori. Coba lagi." };
  }

  revalidateAll();
  return { status: "success", message: "Kategori diperbarui." };
}

export async function deleteCategoryAction(id: string): Promise<FormState> {
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) {
    return { status: "error", message: "Kategori tidak valid." };
  }

  const userId = await currentUserId();
  if (!userId) return { status: "error", message: "Sesi Anda sudah berakhir." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("id", parsed.data)
    .eq("user_id", userId);

  if (error) {
    return { status: "error", message: "Gagal menghapus kategori. Coba lagi." };
  }

  revalidateAll();
  return { status: "success", message: "Kategori dihapus." };
}

"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import type { FormState } from "@/lib/form-state";
import { findAmount } from "@/lib/parsers/amount";
import { createClient } from "@/lib/supabase/server";

const walletSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama dompet wajib diisi")
    .max(60, "Nama maksimal 60 karakter"),
  description: z
    .string()
    .trim()
    .max(120, "Deskripsi maksimal 120 karakter")
    .optional(),
});

const updateSchema = walletSchema.extend({ id: z.string().uuid() });

function fieldErrorsOf(error: z.ZodError): Record<string, string[] | undefined> {
  return z.flattenError(error).fieldErrors;
}

async function currentUserId(): Promise<string | null> {
  const user = await getCurrentUser();
  return user?.id ?? null;
}

/** Accept "2jt", "1.500.000", "1500000" or "0". */
function parseBalance(value: FormDataEntryValue | null): number | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return 0;
  if (/^0+$/.test(trimmed)) return 0;
  const match = findAmount(trimmed);
  return match ? match.amount : null;
}

function revalidateAll() {
  revalidatePath("/dompet");
  revalidatePath("/dashboard");
}

export async function createWalletAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = walletSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? undefined,
  });
  const balance = parseBalance(formData.get("balance"));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Periksa kembali data dompet.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }
  if (balance === null) {
    return {
      status: "error",
      message: "Nominal saldo tidak valid. Contoh: 250000 atau 2jt.",
      fieldErrors: { balance: ["Nominal saldo tidak valid"] },
    };
  }

  const userId = await currentUserId();
  if (!userId) return { status: "error", message: "Sesi Anda sudah berakhir." };

  const supabase = await createClient();
  const { error } = await supabase.from("wallets").insert({
    user_id: userId,
    name: parsed.data.name,
    description: parsed.data.description || null,
    balance,
    icon: "account_balance_wallet",
  });

  if (error) {
    return { status: "error", message: "Gagal menyimpan dompet. Coba lagi." };
  }

  revalidateAll();
  return { status: "success", message: "Dompet ditambahkan." };
}

export async function updateWalletAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = updateSchema.safeParse({
    id: formData.get("id"),
    name: formData.get("name"),
    description: formData.get("description") ?? undefined,
  });
  const balance = parseBalance(formData.get("balance"));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Periksa kembali data dompet.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }
  if (balance === null) {
    return {
      status: "error",
      message: "Nominal saldo tidak valid. Contoh: 250000 atau 2jt.",
      fieldErrors: { balance: ["Nominal saldo tidak valid"] },
    };
  }

  const userId = await currentUserId();
  if (!userId) return { status: "error", message: "Sesi Anda sudah berakhir." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("wallets")
    .update({
      name: parsed.data.name,
      description: parsed.data.description || null,
      balance,
    })
    .eq("id", parsed.data.id)
    .eq("user_id", userId);

  if (error) {
    return { status: "error", message: "Gagal memperbarui dompet. Coba lagi." };
  }

  revalidateAll();
  return { status: "success", message: "Dompet diperbarui." };
}

export async function deleteWalletAction(id: string): Promise<FormState> {
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) {
    return { status: "error", message: "Dompet tidak valid." };
  }

  const userId = await currentUserId();
  if (!userId) return { status: "error", message: "Sesi Anda sudah berakhir." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("wallets")
    .delete()
    .eq("id", parsed.data)
    .eq("user_id", userId);

  if (error) {
    return { status: "error", message: "Gagal menghapus dompet. Coba lagi." };
  }

  revalidateAll();
  return { status: "success", message: "Dompet dihapus." };
}

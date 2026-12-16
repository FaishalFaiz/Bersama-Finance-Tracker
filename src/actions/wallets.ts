"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import type { FormState } from "@/lib/form-state";
import { findAmount } from "@/lib/parsers/amount";
import { getLifetimeSummary, getWallets } from "@/lib/supabase/queries";
import { createClient } from "@/lib/supabase/server";
import { formatRupiah } from "@/lib/utils/format";
import { checkWalletAllocation } from "@/lib/wallets/allocation";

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

const transferSchema = z.object({
  from: z.string().uuid("Dompet asal tidak valid"),
  to: z.string().uuid("Dompet tujuan tidak valid"),
  amount: z.string().trim().min(1, "Nominal wajib diisi"),
});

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

  const [lifetime, wallets] = await Promise.all([
    getLifetimeSummary(userId),
    getWallets(userId),
  ]);
  const allocated = wallets.reduce((sum, wallet) => sum + Number(wallet.balance), 0);
  const allocation = checkWalletAllocation({
    saldo: lifetime.balance,
    allocatedByOthers: allocated,
    requested: balance,
  });
  if (!allocation.ok) {
    return {
      status: "error",
      message: allocation.message ?? "Saldo dompet melebihi saldo utama.",
      fieldErrors: { balance: [allocation.message ?? "Melebihi saldo utama"] },
    };
  }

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

  const [lifetime, wallets] = await Promise.all([
    getLifetimeSummary(userId),
    getWallets(userId),
  ]);
  const current = wallets.find((wallet) => wallet.id === parsed.data.id);
  if (!current) {
    return { status: "error", message: "Dompet tidak ditemukan." };
  }

  const allocatedByOthers = wallets.reduce(
    (sum, wallet) =>
      wallet.id === current.id ? sum : sum + Number(wallet.balance),
    0,
  );
  const allocation = checkWalletAllocation({
    saldo: lifetime.balance,
    allocatedByOthers,
    requested: balance,
  });
  if (!allocation.ok) {
    return {
      status: "error",
      message: allocation.message ?? "Saldo dompet melebihi saldo utama.",
      fieldErrors: { balance: [allocation.message ?? "Melebihi saldo utama"] },
    };
  }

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

/**
 * Memindahkan saldo antar dompet. Total alokasi tidak berubah sehingga
 * operasi ini tidak bisa membuat total dompet melebihi saldo utama.
 */
export async function transferWalletAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = transferSchema.safeParse({
    from: formData.get("from"),
    to: formData.get("to"),
    amount: formData.get("amount"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Periksa kembali data pemindahan saldo.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }
  if (parsed.data.from === parsed.data.to) {
    return {
      status: "error",
      message: "Pilih dua dompet yang berbeda.",
      fieldErrors: { to: ["Dompet tujuan harus berbeda dari dompet asal"] },
    };
  }

  const amount = parseBalance(formData.get("amount"));
  if (!amount || amount <= 0) {
    return {
      status: "error",
      message: "Nominal pemindahan tidak valid. Contoh: 500000 atau 500rb.",
      fieldErrors: { amount: ["Nominal tidak valid"] },
    };
  }

  const userId = await currentUserId();
  if (!userId) return { status: "error", message: "Sesi Anda sudah berakhir." };

  const wallets = await getWallets(userId);
  const from = wallets.find((wallet) => wallet.id === parsed.data.from);
  const to = wallets.find((wallet) => wallet.id === parsed.data.to);
  if (!from || !to) {
    return { status: "error", message: "Dompet tidak ditemukan." };
  }

  const fromBalance = Number(from.balance);
  const toBalance = Number(to.balance);
  if (fromBalance < amount) {
    return {
      status: "error",
      message: `Saldo dompet "${from.name}" hanya ${formatRupiah(fromBalance)}. Tidak bisa memindahkan ${formatRupiah(amount)}.`,
      fieldErrors: { amount: ["Melebihi saldo dompet asal"] },
    };
  }

  const supabase = await createClient();
  const { error: fromError } = await supabase
    .from("wallets")
    .update({ balance: fromBalance - amount })
    .eq("id", from.id)
    .eq("user_id", userId);
  if (fromError) {
    return { status: "error", message: "Gagal memindahkan saldo. Coba lagi." };
  }

  const { error: toError } = await supabase
    .from("wallets")
    .update({ balance: toBalance + amount })
    .eq("id", to.id)
    .eq("user_id", userId);
  if (toError) {
    // Kembalikan saldo dompet asal supaya dana tidak hilang.
    await supabase
      .from("wallets")
      .update({ balance: fromBalance })
      .eq("id", from.id)
      .eq("user_id", userId);
    return { status: "error", message: "Gagal memindahkan saldo. Coba lagi." };
  }

  revalidateAll();
  return { status: "success", message: "Saldo berhasil dipindahkan." };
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

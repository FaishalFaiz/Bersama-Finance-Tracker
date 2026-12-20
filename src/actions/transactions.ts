"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import type { FormState } from "@/lib/form-state";
import { findAmount } from "@/lib/parsers/amount";
import { createClient } from "@/lib/supabase/server";
import { fromWib, wibParts } from "@/lib/utils/datetime";
import type { Transaction } from "@/types/database";

export async function getTransactionsAction(
  userId: string,
  range?: { start: string; end: string },
  limit = 50,
  offset = 0,
  type?: "income" | "expense",
): Promise<Transaction[]> {
  const supabase = await createClient();
  let query = supabase
    .from("transactions")
    .select("*, category:categories(name, type)", { count: "estimated" })
    .eq("user_id", userId)
    .eq("status", "confirmed")
    .order("occurred_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (range) {
    query = query.gte("occurred_at", range.start).lt("occurred_at", range.end);
  }
  if (type) {
    query = query.eq("type", type);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function countTransactionsAction(
  userId: string,
  range?: { start: string; end: string },
  type?: "income" | "expense",
): Promise<number> {
  const supabase = await createClient();
  let query = supabase
    .from("transactions")
    .select("*", { head: true, count: "exact" })
    .eq("user_id", userId)
    .eq("status", "confirmed");

  if (range) {
    query = query.gte("occurred_at", range.start).lt("occurred_at", range.end);
  }
  if (type) {
    query = query.eq("type", type);
  }

  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}

const transactionBaseSchema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z.string().trim().min(1, "Nominal wajib diisi"),
  categoryId: z
    .union([z.literal(""), z.string().uuid("Kategori tidak valid")])
    .optional(),
  walletId: z.union([z.literal(""), z.string().uuid("Dompet tidak valid")]).optional(),
  occurredAt: z.string().trim().min(1, "Tanggal & waktu wajib diisi"),
  merchant: z.string().trim().max(120, "Nama merchant maksimal 120 karakter").optional(),
  description: z.string().trim().max(280, "Catatan maksimal 280 karakter").optional(),
});

const transactionUpdateSchema = transactionBaseSchema.extend({
  id: z.string().uuid("Transaksi tidak valid"),
});

const LOCAL_DATETIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2})?$/;

function parseWibDateTime(value: string): Date | null {
  const match = LOCAL_DATETIME.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);

  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) {
    return null;
  }

  const date = fromWib({ year, month: month - 1, day, hour, minute });
  const check = wibParts(date);
  if (
    check.year !== year ||
    check.month !== month - 1 ||
    check.day !== day ||
    check.hour !== hour ||
    check.minute !== minute
  ) {
    return null;
  }
  return date;
}

function fieldErrorsOf(error: z.ZodError): Record<string, string[] | undefined> {
  return z.flattenError(error).fieldErrors;
}

async function currentUserId(): Promise<string | null> {
  const user = await getCurrentUser();
  return user?.id ?? null;
}

function revalidateAll() {
  revalidatePath("/dashboard");
  revalidatePath("/riwayat");
  revalidatePath("/laporan");
  revalidatePath("/dompet");
  revalidatePath("/anggaran");
}

type TransactionFields = z.infer<typeof transactionBaseSchema>;

type ValidatedTransaction =
  | {
      ok: true;
      data: TransactionFields;
      amount: number;
      occurredAt: Date;
      categoryId: string | null;
      walletId: string | null;
    }
  | { ok: false; state: FormState };

async function validateTransactionFields(
  input: TransactionFields,
): Promise<ValidatedTransaction> {
  const amountMatch = findAmount(input.amount);
  if (!amountMatch || amountMatch.amount <= 0) {
    return {
      ok: false,
      state: {
        status: "error",
        message: "Nominal tidak valid. Contoh: 25000, 25rb, atau 2jt.",
        fieldErrors: { amount: ["Nominal tidak valid"] },
      },
    };
  }

  const occurredAt = parseWibDateTime(input.occurredAt);
  if (!occurredAt) {
    return {
      ok: false,
      state: {
        status: "error",
        message: "Tanggal & waktu tidak valid.",
        fieldErrors: { occurredAt: ["Tanggal & waktu tidak valid"] },
      },
    };
  }

  const userId = await currentUserId();
  if (!userId) {
    return {
      ok: false,
      state: { status: "error", message: "Sesi Anda sudah berakhir." },
    };
  }

  const supabase = await createClient();

  const categoryId = input.categoryId?.trim() || null;
  if (categoryId) {
    const { data: category, error } = await supabase
      .from("categories")
      .select("id, type")
      .eq("id", categoryId)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) {
      return {
        ok: false,
        state: {
          status: "error",
          message: "Gagal memeriksa kategori. Coba lagi.",
        },
      };
    }
    if (!category) {
      return {
        ok: false,
        state: {
          status: "error",
          message: "Kategori tidak ditemukan.",
          fieldErrors: { categoryId: ["Kategori tidak ditemukan"] },
        },
      };
    }
    if (category.type !== input.type) {
      return {
        ok: false,
        state: {
          status: "error",
          message: "Kategori tidak sesuai dengan tipe transaksi.",
          fieldErrors: {
            categoryId: ["Pilih kategori yang sesuai dengan tipe transaksi"],
          },
        },
      };
    }
  }

  const walletId = input.walletId?.trim() || null;
  if (walletId) {
    const { data: wallet, error } = await supabase
      .from("wallets")
      .select("id")
      .eq("id", walletId)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) {
      return {
        ok: false,
        state: {
          status: "error",
          message: "Gagal memeriksa dompet. Coba lagi.",
        },
      };
    }
    if (!wallet) {
      return {
        ok: false,
        state: {
          status: "error",
          message: "Dompet tidak ditemukan.",
          fieldErrors: { walletId: ["Dompet tidak ditemukan"] },
        },
      };
    }
  }

  return {
    ok: true,
    data: input,
    amount: amountMatch.amount,
    occurredAt,
    categoryId,
    walletId,
  };
}

export async function createTransactionAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = transactionBaseSchema.safeParse({
    type: formData.get("type"),
    amount: formData.get("amount"),
    categoryId: formData.get("categoryId") ?? undefined,
    walletId: formData.get("walletId") ?? undefined,
    occurredAt: formData.get("occurredAt"),
    merchant: formData.get("merchant") ?? undefined,
    description: formData.get("description") ?? undefined,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Periksa kembali data transaksi.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }

  const validated = await validateTransactionFields(parsed.data);
  if (!validated.ok) return validated.state;

  const userId = await currentUserId();
  if (!userId) {
    return { status: "error", message: "Sesi Anda sudah berakhir." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("transactions").insert({
    user_id: userId,
    type: validated.data.type,
    amount: validated.amount,
    category_id: validated.categoryId,
    wallet_id: validated.walletId,
    merchant: validated.data.merchant || null,
    description: validated.data.description || null,
    occurred_at: validated.occurredAt.toISOString(),
    source: "web",
    channel: null,
    status: "confirmed",
  });

  if (error) {
    return {
      status: "error",
      message: "Gagal menyimpan transaksi. Coba lagi.",
    };
  }

  revalidateAll();
  return { status: "success", message: "Transaksi ditambahkan." };
}

export async function updateTransactionAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = transactionUpdateSchema.safeParse({
    id: formData.get("id"),
    type: formData.get("type"),
    amount: formData.get("amount"),
    categoryId: formData.get("categoryId") ?? undefined,
    walletId: formData.get("walletId") ?? undefined,
    occurredAt: formData.get("occurredAt"),
    merchant: formData.get("merchant") ?? undefined,
    description: formData.get("description") ?? undefined,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Periksa kembali data transaksi.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }

  const validated = await validateTransactionFields(parsed.data);
  if (!validated.ok) return validated.state;

  const userId = await currentUserId();
  if (!userId) {
    return { status: "error", message: "Sesi Anda sudah berakhir." };
  }

  const supabase = await createClient();
  const { data: existing, error: findError } = await supabase
    .from("transactions")
    .select("id, status")
    .eq("id", parsed.data.id)
    .eq("user_id", userId)
    .maybeSingle();

  if (findError) {
    return {
      status: "error",
      message: "Gagal memeriksa transaksi. Coba lagi.",
    };
  }
  if (!existing) {
    return { status: "error", message: "Transaksi tidak ditemukan." };
  }
  if (existing.status !== "confirmed") {
    return {
      status: "error",
      message: "Hanya transaksi terkonfirmasi yang bisa diubah.",
    };
  }

  const { error } = await supabase
    .from("transactions")
    .update({
      type: validated.data.type,
      amount: validated.amount,
      category_id: validated.categoryId,
      wallet_id: validated.walletId,
      merchant: validated.data.merchant || null,
      description: validated.data.description || null,
      occurred_at: validated.occurredAt.toISOString(),
    })
    .eq("id", parsed.data.id)
    .eq("user_id", userId);

  if (error) {
    return {
      status: "error",
      message: "Gagal memperbarui transaksi. Coba lagi.",
    };
  }

  revalidateAll();
  return { status: "success", message: "Transaksi diperbarui." };
}

export async function deleteTransactionAction(id: string): Promise<FormState> {
  const parsed = z.string().uuid("Transaksi tidak valid").safeParse(id);
  if (!parsed.success) {
    return { status: "error", message: "Transaksi tidak valid." };
  }

  const userId = await currentUserId();
  if (!userId) {
    return { status: "error", message: "Sesi Anda sudah berakhir." };
  }

  const supabase = await createClient();
  const { data: existing, error: findError } = await supabase
    .from("transactions")
    .select("id, status")
    .eq("id", parsed.data)
    .eq("user_id", userId)
    .maybeSingle();

  if (findError) {
    return {
      status: "error",
      message: "Gagal memeriksa transaksi. Coba lagi.",
    };
  }
  if (!existing) {
    return { status: "error", message: "Transaksi tidak ditemukan." };
  }
  if (existing.status !== "confirmed") {
    return {
      status: "error",
      message: "Hanya transaksi terkonfirmasi yang bisa dihapus.",
    };
  }

  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", parsed.data)
    .eq("user_id", userId);

  if (error) {
    return { status: "error", message: "Gagal menghapus transaksi. Coba lagi." };
  }

  revalidateAll();
  return { status: "success", message: "Transaksi dihapus." };
}

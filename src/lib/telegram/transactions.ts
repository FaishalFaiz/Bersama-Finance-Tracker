import "server-only";

import type { CategoryOption } from "@/lib/gemini/categorize";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentMonthRange } from "@/lib/utils/period";
import type {
  Transaction,
  TransactionSource,
  TransactionStatus,
  TransactionType,
} from "@/types/database";

export interface CreateTransactionInput {
  userId: string;
  type: TransactionType;
  amount: number;
  categoryId: string | null;
  /**
   * Dompet yang menanggung transaksi ini. Dompet adalah pembagian saldo, jadi
   * pengeluaran/pemasukan yang punya wallet_id ikut menggeser saldo dompet
   * lewat trigger `sync_wallet_balance`.
   */
  walletId?: string | null;
  merchant: string | null;
  description: string;
  occurredAt: Date;
  rawInput: string;
  chatId: number;
  messageId: number;
  aiConfidence: number | null;
  /** Where the transaction came from; defaults to "text". */
  source?: TransactionSource;
  /**
   * Distinguishes multiple transactions that come from the same Telegram
   * message ("gaji 5jt, tas 2,5jt"), because the dedupe key would otherwise
   * collapse them into one row.
   */
  sourceSuffix?: string;
}

async function insertTransaction(
  input: CreateTransactionInput,
  status: TransactionStatus,
): Promise<Transaction> {
  const supabase = createAdminClient();
  const sourceMessageId = `${input.chatId}:${input.messageId}${
    input.sourceSuffix ? `:${input.sourceSuffix}` : ""
  }`;

  const { data: existing } = await supabase
    .from("transactions")
    .select("*")
    .eq("channel", "telegram")
    .eq("source_message_id", sourceMessageId)
    .maybeSingle();

  if (existing) return existing;

  const { data, error } = await supabase
    .from("transactions")
    .insert({
      user_id: input.userId,
      type: input.type,
      amount: input.amount,
      category_id: input.categoryId,
      wallet_id: input.walletId ?? null,
      merchant: input.merchant,
      description: input.description,
      occurred_at: input.occurredAt.toISOString(),
      source: input.source ?? "text",
      channel: "telegram",
      status,
      source_message_id: sourceMessageId,
      raw_input: input.rawInput,
      ai_confidence: input.aiConfidence,
    })
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

export function createPendingTransaction(
  input: CreateTransactionInput,
): Promise<Transaction> {
  return insertTransaction(input, "pending");
}

/** Fast path: save straight away when the parse is unambiguous. */
export function createConfirmedTransaction(
  input: CreateTransactionInput,
): Promise<Transaction> {
  return insertTransaction(input, "confirmed");
}


export async function loadCategoriesForUser(userId: string): Promise<CategoryOption[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, type")
    .eq("user_id", userId)
    .order("type", { ascending: true })
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function loadTransaction(
  transactionId: string,
  userId: string,
): Promise<Transaction | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("transactions")
    .select("*")
    .eq("id", transactionId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function updateTransaction(
  transactionId: string,
  userId: string,
  patch: Partial<Pick<Transaction, "status" | "category_id" | "type">>,
): Promise<Transaction | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("transactions")
    .update(patch)
    .eq("id", transactionId)
    .eq("user_id", userId)
    .select("*")
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function categoryName(
  userId: string,
  categoryId: string | null,
): Promise<string | null> {
  if (!categoryId) return null;
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("categories")
    .select("name")
    .eq("id", categoryId)
    .eq("user_id", userId)
    .maybeSingle();
  return data?.name ?? null;
}

export async function monthlySummary(userId: string): Promise<{
  income: number;
  expense: number;
  balance: number;
}> {
  const supabase = createAdminClient();
  const range = currentMonthRange();

  const { data, error } = await supabase
    .from("transactions")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "confirmed")
    .gte("occurred_at", range.start)
    .lt("occurred_at", range.end);

  if (error) throw error;

  let income = 0;
  let expense = 0;
  for (const row of data ?? []) {
    if (row.type === "income") income += Number(row.amount);
    else expense += Number(row.amount);
  }
  return { income, expense, balance: income - expense };
}

export async function deleteLastTelegramTransaction(
  userId: string,
): Promise<Transaction | null> {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("transactions")
    .select("*")
    .eq("user_id", userId)
    .eq("channel", "telegram")
    .eq("status", "confirmed")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const { error: deleteError } = await supabase
    .from("transactions")
    .delete()
    .eq("id", data.id)
    .eq("user_id", userId);

  if (deleteError) throw deleteError;
  return data;
}

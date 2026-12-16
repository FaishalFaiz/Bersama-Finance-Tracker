import "server-only";

import { createClient } from "@/lib/supabase/server";
import type {
  Budget,
  Category,
  Identity,
  Profile,
  Transaction,
  Wallet,
} from "@/types/database";

/**
 * Every helper here receives an explicit userId and adds it to the query
 * filter — defence in depth on top of RLS. Never query user tables
 * without a userId filter outside the service-role bot code.
 */

export async function getProfile(userId: string): Promise<Profile | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getTelegramIdentity(
  userId: string,
): Promise<Identity | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("identities")
    .select("*")
    .eq("user_id", userId)
    .eq("provider", "telegram")
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getCategories(userId: string): Promise<Category[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("user_id", userId)
    .order("type", { ascending: true })
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function getWallets(userId: string): Promise<Wallet[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wallets")
    .select("*")
    .eq("user_id", userId)
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function getBudgets(userId: string): Promise<Budget[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("budgets")
    .select("*")
    .eq("user_id", userId)
    .order("period_start", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export interface LifetimeSummary {
  income: number;
  expense: number;
  /** Saldo utama: pemasukan − pengeluaran sepanjang waktu. */
  balance: number;
}

/** Saldo utama (bukan bulanan) yang menjadi plafon total alokasi dompet. */
export async function getLifetimeSummary(userId: string): Promise<LifetimeSummary> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select("type, amount")
    .eq("user_id", userId)
    .eq("status", "confirmed");
  if (error) throw error;

  let income = 0;
  let expense = 0;
  for (const row of data ?? []) {
    if (row.type === "income") {
      income += Number(row.amount);
    } else {
      expense += Number(row.amount);
    }
  }
  return { income, expense, balance: income - expense };
}

export async function getTransactions(
  userId: string,
  range?: { start: string; end: string },
  limit = 50,
  offset = 0,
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

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function countTransactions(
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

export interface DashboardSummary {
  income: number;
  expense: number;
  balance: number;
  incomeCount: number;
  expenseCount: number;
}

export async function getMonthlySummary(
  userId: string,
  range: { start: string; end: string },
): Promise<DashboardSummary> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "confirmed")
    .gte("occurred_at", range.start)
    .lt("occurred_at", range.end);
  if (error) throw error;

  const summary: DashboardSummary = {
    income: 0,
    expense: 0,
    balance: 0,
    incomeCount: 0,
    expenseCount: 0,
  };

  for (const row of data ?? []) {
    if (row.type === "income") {
      summary.income += Number(row.amount);
      summary.incomeCount += 1;
    } else {
      summary.expense += Number(row.amount);
      summary.expenseCount += 1;
    }
  }
  summary.balance = summary.income - summary.expense;
  return summary;
}

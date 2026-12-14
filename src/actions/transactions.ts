"use server";

import { createClient } from "@/lib/supabase/server";
import type { Transaction } from "@/types/database";

export async function getTransactionsAction(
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

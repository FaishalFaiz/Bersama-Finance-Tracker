import "server-only";

import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { wibDateKey } from "@/lib/utils/datetime";

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

/** Download every row the user owns as a JSON file (GDPR-style export). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return errorResponse(
      "unauthorized",
      "Masuk dulu untuk mengekspor data Anda.",
      401,
    );
  }

  const supabase = await createClient();

  const [profile, categories, wallets, transactions, budgets, merchantRules, identities] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase.from("categories").select("*").eq("user_id", user.id),
      supabase.from("wallets").select("*").eq("user_id", user.id),
      supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .order("occurred_at", { ascending: true }),
      supabase.from("budgets").select("*").eq("user_id", user.id),
      supabase.from("merchant_rules").select("*").eq("user_id", user.id),
      supabase
        .from("identities")
        .select("provider, external_id, username, created_at")
        .eq("user_id", user.id),
    ]);

  const failure = [
    profile.error,
    categories.error,
    wallets.error,
    transactions.error,
    budgets.error,
    merchantRules.error,
    identities.error,
  ].find(Boolean);

  if (failure) {
    return errorResponse(
      "export_failed",
      "Gagal menyiapkan ekspor data. Coba lagi.",
      500,
    );
  }

  const payload = {
    exported_at: new Date().toISOString(),
    format: "bersama-export/v1",
    account: { id: user.id, email: user.email ?? null },
    profile: profile.data ?? null,
    categories: categories.data ?? [],
    wallets: wallets.data ?? [],
    transactions: transactions.data ?? [],
    budgets: budgets.data ?? [],
    merchant_rules: merchantRules.data ?? [],
    identities: identities.data ?? [],
  };

  const filename = `bersama-export-${wibDateKey()}.json`;

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "no-store",
    },
  });
}

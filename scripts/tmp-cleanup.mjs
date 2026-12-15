import { createClient } from "@supabase/supabase-js";

const userId = process.argv[2];
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

const targets = ["liburan", "Liburan", "Nikah", "Liburan Tahunan", "Liburan Akhir Tahun"];

const { data: cats } = await supabase
  .from("categories")
  .select("id, name")
  .eq("user_id", userId)
  .in("name", targets);
if (cats?.length) {
  await supabase
    .from("budgets")
    .delete()
    .eq("user_id", userId)
    .in(
      "category_id",
      cats.map((c) => c.id),
    );
  await supabase
    .from("categories")
    .delete()
    .eq("user_id", userId)
    .in(
      "id",
      cats.map((c) => c.id),
    );
}

const [wallets, budgets, categories] = await Promise.all([
  supabase.from("wallets").select("name, balance").eq("user_id", userId),
  supabase.from("budgets").select("amount, period_start").eq("user_id", userId),
  supabase.from("categories").select("name, type").eq("user_id", userId),
]);

console.log(
  JSON.stringify({
    wallets: wallets.data,
    budgets: budgets.data,
    categoryCount: categories.data?.length,
    extraCategories: (categories.data ?? [])
      .map((c) => c.name)
      .filter((n) => n === "liburan" || n === "Liburan"),
  }),
);

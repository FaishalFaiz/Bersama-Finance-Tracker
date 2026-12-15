import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

const { data: profiles, error } = await supabase
  .from("profiles")
  .select("id, display_name, email")
  .limit(5);

if (error) {
  console.error(error);
  process.exit(1);
}

for (const profile of profiles ?? []) {
  const [wallets, categories, budgets, transactions] = await Promise.all([
    supabase.from("wallets").select("name, balance").eq("user_id", profile.id),
    supabase.from("categories").select("name, type").eq("user_id", profile.id),
    supabase.from("budgets").select("amount, period_start").eq("user_id", profile.id),
    supabase
      .from("transactions")
      .select("*", { head: true, count: "exact" })
      .eq("user_id", profile.id),
  ]);

  console.log(
    JSON.stringify({
      id: profile.id,
      name: profile.display_name,
      email: profile.email,
      wallets: wallets.data ?? [],
      categories: (categories.data ?? []).length,
      budgets: budgets.data ?? [],
      transactions: transactions.count ?? 0,
    }),
  );
}

import {
  getBudgets,
  getCategories,
  getProfile,
  getTransactions,
  getWallets,
} from "@/lib/supabase/queries";
import type { Budget, Category, Transaction, Wallet } from "@/types/database";

export interface DashboardData {
  profile: Awaited<ReturnType<typeof getProfile>>;
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
}

export async function loadDashboardData(userId: string): Promise<DashboardData> {
  const [profile, wallets, categories, transactions, budgets] =
    await Promise.all([
      getProfile(userId),
      getWallets(userId),
      getCategories(userId),
      getTransactions(userId, undefined, 50),
      getBudgets(userId),
    ]);

  return { profile, wallets, categories, transactions, budgets };
}

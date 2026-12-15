import "server-only";

import { CATEGORY_ICONS } from "@/lib/constants/categories";
import { matchCategory } from "@/lib/gemini/categorize";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadCategoriesForUser } from "@/lib/telegram/transactions";
import { wibDateKey } from "@/lib/utils/datetime";
import { formatRupiah } from "@/lib/utils/format";
import {
  currentMonthRange,
  parseMonthArgument,
  previousMonthRange,
  type DateRange,
} from "@/lib/utils/period";
import type { TransactionType } from "@/types/database";

/**
 * CRUD for the "supporting" tables (dompet, kategori, anggaran) driven by the
 * Telegram assistant. Runs with the service role, so every query is scoped to
 * `user_id` explicitly.
 */

export interface ManageOutcome {
  ok: boolean;
  message: string;
}

export type ManageKind = "wallet" | "category" | "budget";

/** Destructive action that must be confirmed with an inline button first. */
export interface PendingDelete {
  kind: ManageKind;
  id: string;
  label: string;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalize(value: string): string {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

function cleanName(value: string, max = 40): string {
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function positiveAmount(value: unknown): number | null {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return null;
  const rounded = Math.round(parsed);
  if (rounded < 0) return null;
  return rounded;
}

// ── Dompet ────────────────────────────────────────────────────────────────

interface WalletRow {
  id: string;
  name: string;
  balance: number;
  description: string | null;
}

async function loadWallets(userId: string): Promise<WalletRow[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("wallets")
    .select("id, name, balance, description")
    .eq("user_id", userId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    balance: Number(row.balance),
    description: row.description,
  }));
}

function matchWallet(wallets: WalletRow[], name: string): WalletRow | null {
  const target = normalize(name);
  if (!target) return null;

  return (
    wallets.find((wallet) => normalize(wallet.name) === target) ??
    wallets.find((wallet) => normalize(wallet.name).includes(target)) ??
    wallets.find((wallet) => target.includes(normalize(wallet.name))) ??
    null
  );
}

export async function getWalletList(userId: string): Promise<Array<{ name: string; balance: number }>> {
  const wallets = await loadWallets(userId);
  return wallets.map((wallet) => ({ name: wallet.name, balance: wallet.balance }));
}

export async function createWallet(
  userId: string,
  input: { name: string; balance?: number | null; description?: string | null },
): Promise<ManageOutcome> {
  const name = cleanName(input.name, 60);
  if (!name) return { ok: false, message: "Nama dompet belum disebutkan." };

  const wallets = await loadWallets(userId);
  const existing = matchWallet(wallets, name);
  if (existing) {
    return { ok: false, message: `Dompet "${existing.name}" sudah ada.` };
  }

  const balance = positiveAmount(input.balance ?? 0);
  if (balance === null) {
    return { ok: false, message: "Nominal saldo dompet tidak valid." };
  }

  const supabase = createAdminClient();
  const { error } = await supabase.from("wallets").insert({
    user_id: userId,
    name,
    description: input.description ? cleanName(input.description, 120) : null,
    balance,
    icon: "account_balance_wallet",
  });

  if (error) return { ok: false, message: "Gagal membuat dompet. Coba lagi." };
  return {
    ok: true,
    message: `✅ Dompet "${name}" dibuat dengan saldo ${formatRupiah(balance)}.`,
  };
}

export async function updateWallet(
  userId: string,
  input: {
    name: string;
    newName?: string | null;
    balance?: number | null;
    addBalance?: number | null;
    description?: string | null;
  },
): Promise<ManageOutcome> {
  const wallets = await loadWallets(userId);
  const wallet = matchWallet(wallets, input.name);
  if (!wallet) {
    const available = wallets.map((item) => item.name).join(", ");
    return {
      ok: false,
      message: available
        ? `Dompet "${input.name}" tidak ditemukan. Dompet kamu: ${available}.`
        : "Kamu belum punya dompet. Buat dulu, misalnya: buat dompet Nikah 2jt.",
    };
  }

  const patch: {
    name?: string;
    balance?: number;
    description?: string | null;
  } = {};

  if (typeof input.balance === "number" && Number.isFinite(input.balance)) {
    const next = positiveAmount(input.balance);
    if (next === null) return { ok: false, message: "Nominal saldo dompet tidak valid." };
    patch.balance = next;
  } else if (typeof input.addBalance === "number" && Number.isFinite(input.addBalance)) {
    const delta = Math.round(input.addBalance);
    const next = Math.max(0, wallet.balance + delta);
    patch.balance = next;
  }

  if (input.newName) {
    const newName = cleanName(input.newName, 60);
    if (!newName) return { ok: false, message: "Nama baru dompet tidak valid." };
    const clash = matchWallet(
      wallets.filter((item) => item.id !== wallet.id),
      newName,
    );
    if (clash) {
      return { ok: false, message: `Sudah ada dompet bernama "${clash.name}".` };
    }
    patch.name = newName;
  }

  if (input.description !== undefined && input.description !== null) {
    patch.description = cleanName(input.description, 120) || null;
  }

  if (Object.keys(patch).length === 0) {
    return {
      ok: false,
      message: `Tidak ada perubahan untuk dompet "${wallet.name}". Sebutkan saldo/nama baru.`,
    };
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("wallets")
    .update(patch)
    .eq("id", wallet.id)
    .eq("user_id", userId);

  if (error) return { ok: false, message: "Gagal memperbarui dompet. Coba lagi." };

  const label = patch.name ?? wallet.name;
  const nextBalance = patch.balance ?? wallet.balance;
  const delta = nextBalance - wallet.balance;
  const deltaNote =
    delta === 0
      ? ""
      : ` (${delta > 0 ? "+" : "−"}${formatRupiah(Math.abs(delta))})`;

  return {
    ok: true,
    message: `✅ Dompet "${label}" diperbarui. Saldo sekarang ${formatRupiah(nextBalance)}${deltaNote}.`,
  };
}

export async function requestDeleteWallet(
  userId: string,
  name: string,
): Promise<{ outcome: ManageOutcome; pending?: PendingDelete }> {
  const wallets = await loadWallets(userId);
  const wallet = matchWallet(wallets, name);
  if (!wallet) {
    return {
      outcome: { ok: false, message: `Dompet "${name}" tidak ditemukan.` },
    };
  }

  return {
    outcome: {
      ok: true,
      message: [
        `🗑️ Hapus dompet "${wallet.name}"?`,
        "",
        `Saldo dompet: ${formatRupiah(wallet.balance)}`,
        "Transaksi lama yang memakai dompet ini akan kehilangan penanda dompet.",
        "",
        "Tekan tombol di bawah untuk melanjutkan.",
      ].join("\n"),
    },
    pending: { kind: "wallet", id: wallet.id, label: `dompet "${wallet.name}"` },
  };
}

// ── Kategori ──────────────────────────────────────────────────────────────

export async function getCategoryList(userId: string, type?: "expense" | "income") {
  const categories = await loadCategoriesForUser(userId);
  return categories
    .filter((category) => (type ? category.type === type : true))
    .map((category) => ({ name: category.name, type: category.type }));
}

export async function createCategory(
  userId: string,
  input: { name: string; type: TransactionType },
): Promise<ManageOutcome> {
  const name = cleanName(input.name);
  if (!name) return { ok: false, message: "Nama kategori belum disebutkan." };

  const categories = await loadCategoriesForUser(userId);
  const existing = categories.find(
    (category) =>
      category.type === input.type && normalize(category.name) === normalize(name),
  );
  if (existing) {
    return { ok: false, message: `Kategori "${existing.name}" sudah ada.` };
  }

  const supabase = createAdminClient();
  const { error } = await supabase.from("categories").insert({
    user_id: userId,
    name,
    type: input.type,
    icon: CATEGORY_ICONS[name] ?? "category",
  });

  if (error) return { ok: false, message: "Gagal membuat kategori. Coba lagi." };
  return {
    ok: true,
    message: `✅ Kategori ${input.type === "income" ? "pemasukan" : "pengeluaran"} "${name}" dibuat.`,
  };
}

export async function updateCategory(
  userId: string,
  input: { name: string; type: TransactionType; newName: string },
): Promise<ManageOutcome> {
  const categories = await loadCategoriesForUser(userId);
  const category = matchCategory(categories, input.name, input.type);
  if (!category) {
    return { ok: false, message: `Kategori "${input.name}" tidak ditemukan.` };
  }

  const newName = cleanName(input.newName);
  if (!newName) return { ok: false, message: "Nama kategori baru tidak valid." };

  const clash = categories.find(
    (item) =>
      item.id !== category.id &&
      item.type === category.type &&
      normalize(item.name) === normalize(newName),
  );
  if (clash) {
    return { ok: false, message: `Sudah ada kategori bernama "${clash.name}".` };
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("categories")
    .update({ name: newName })
    .eq("id", category.id)
    .eq("user_id", userId);

  if (error) return { ok: false, message: "Gagal mengubah kategori. Coba lagi." };
  return {
    ok: true,
    message: `✅ Kategori "${category.name}" diubah menjadi "${newName}".`,
  };
}

export async function requestDeleteCategory(
  userId: string,
  input: { name: string; type: TransactionType },
): Promise<{ outcome: ManageOutcome; pending?: PendingDelete }> {
  const categories = await loadCategoriesForUser(userId);
  const category = matchCategory(categories, input.name, input.type);
  if (!category) {
    return {
      outcome: {
        ok: false,
        message: `Kategori "${input.name}" tidak ditemukan. Ketik "daftar kategori" untuk melihat namanya.`,
      },
    };
  }

  const supabase = createAdminClient();
  const [{ count: transactionCount }, { count: budgetCount }] = await Promise.all([
    supabase
      .from("transactions")
      .select("*", { head: true, count: "exact" })
      .eq("user_id", userId)
      .eq("category_id", category.id),
    supabase
      .from("budgets")
      .select("*", { head: true, count: "exact" })
      .eq("user_id", userId)
      .eq("category_id", category.id),
  ]);

  const warnings: string[] = [];
  if (transactionCount) {
    warnings.push(
      `${transactionCount} transaksi lama akan menjadi tanpa kategori (nominalnya tetap).`,
    );
  }
  if (budgetCount) {
    warnings.push(`${budgetCount} anggaran pada kategori ini ikut terhapus.`);
  }

  return {
    outcome: {
      ok: true,
      message: [
        `🗑️ Hapus kategori "${category.name}"?`,
        ...(warnings.length > 0 ? ["", ...warnings] : []),
        "",
        "Tekan tombol di bawah untuk melanjutkan.",
      ].join("\n"),
    },
    pending: {
      kind: "category",
      id: category.id,
      label: `kategori "${category.name}"`,
    },
  };
}

// ── Anggaran ──────────────────────────────────────────────────────────────

interface BudgetPeriod {
  range: DateRange;
  start: string;
  end: string;
}

/** First/last day of the requested budget month (WIB). */
export function resolveBudgetPeriod(period?: string | null): BudgetPeriod {
  const value = (period ?? "").trim();
  let range: DateRange;

  if (!value) {
    range = currentMonthRange();
  } else if (/^(bulan[_ ]?lalu|lalu|kemarin)$/i.test(value)) {
    range = previousMonthRange();
  } else {
    range = parseMonthArgument(value) ?? currentMonthRange();
  }

  const start = wibDateKey(new Date(range.start));
  const lastDay = new Date(new Date(range.end).getTime() - 24 * 60 * 60 * 1000);
  return { range, start, end: wibDateKey(lastDay) };
}

export function currentBudgetPeriodKey(): string {
  return wibDateKey(new Date(currentMonthRange().start));
}

async function findExpenseCategory(
  userId: string,
  name: string,
  createIfMissing: boolean,
): Promise<{ id: string; name: string; created: boolean } | null> {
  const categories = await loadCategoriesForUser(userId);
  const matched = matchCategory(categories, name, "expense");
  if (matched) return { id: matched.id, name: matched.name, created: false };
  if (!createIfMissing) return null;

  const clean = cleanName(name);
  if (!clean) return null;

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("categories")
    .insert({
      user_id: userId,
      name: clean,
      type: "expense",
      icon: CATEGORY_ICONS[clean] ?? "category",
    })
    .select("id, name")
    .single();

  if (error || !data) return null;
  return { id: data.id, name: data.name, created: true };
}

export async function setBudget(
  userId: string,
  input: { category: string; amount: number; period?: string | null },
): Promise<ManageOutcome> {
  const amount = positiveAmount(input.amount);
  if (amount === null || amount === 0) {
    return { ok: false, message: "Nominal anggaran tidak valid." };
  }

  const category = await findExpenseCategory(userId, input.category, true);
  if (!category) {
    return {
      ok: false,
      message: `Kategori "${input.category}" tidak bisa dibuat. Coba nama lain.`,
    };
  }

  const period = resolveBudgetPeriod(input.period);
  const supabase = createAdminClient();
  const { data: existing } = await supabase
    .from("budgets")
    .select("id, amount")
    .eq("user_id", userId)
    .eq("category_id", category.id)
    .eq("period_start", period.start)
    .maybeSingle();

  const { error } = await supabase.from("budgets").upsert(
    {
      user_id: userId,
      category_id: category.id,
      amount,
      period_start: period.start,
      period_end: period.end,
    },
    { onConflict: "user_id,category_id,period_start" },
  );

  if (error) return { ok: false, message: "Gagal menyimpan anggaran. Coba lagi." };

  const createdNote = category.created
    ? ` (kategori "${category.name}" dibuat otomatis)`
    : "";
  const action = existing ? "diperbarui" : "dibuat";

  return {
    ok: true,
    message: `✅ Anggaran "${category.name}" ${period.range.label} ${action}: ${formatRupiah(amount)}${createdNote}.`,
  };
}

export async function requestDeleteBudget(
  userId: string,
  input: { category: string; period?: string | null },
): Promise<{ outcome: ManageOutcome; pending?: PendingDelete }> {
  const category = await findExpenseCategory(userId, input.category, false);
  if (!category) {
    return {
      outcome: {
        ok: false,
        message: `Kategori "${input.category}" atau anggarannya tidak ditemukan.`,
      },
    };
  }

  const period = resolveBudgetPeriod(input.period);
  const supabase = createAdminClient();
  const { data: budget } = await supabase
    .from("budgets")
    .select("id, amount")
    .eq("user_id", userId)
    .eq("category_id", category.id)
    .eq("period_start", period.start)
    .maybeSingle();

  if (!budget) {
    return {
      outcome: {
        ok: false,
        message: `Belum ada anggaran "${category.name}" untuk ${period.range.label}.`,
      },
    };
  }

  return {
    outcome: {
      ok: true,
      message: [
        `🗑️ Hapus anggaran "${category.name}" ${period.range.label} (${formatRupiah(Number(budget.amount))})?`,
        "",
        "Tekan tombol di bawah untuk melanjutkan.",
      ].join("\n"),
    },
    pending: {
      kind: "budget",
      id: budget.id,
      label: `anggaran "${category.name}" ${period.range.label}`,
    },
  };
}

// ── Eksekusi hapus (setelah konfirmasi tombol) ─────────────────────────────

export function isManageKind(value: string): value is ManageKind {
  return value === "wallet" || value === "category" || value === "budget";
}

export async function deleteManagedEntity(
  userId: string,
  kind: ManageKind,
  id: string,
): Promise<ManageOutcome> {
  if (!UUID_PATTERN.test(id)) {
    return { ok: false, message: "Aksi tidak valid." };
  }

  const supabase = createAdminClient();

  if (kind === "wallet") {
    const { data } = await supabase
      .from("wallets")
      .select("id, name")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();

    if (!data) return { ok: false, message: "Dompet sudah tidak ada." };

    const { error } = await supabase
      .from("wallets")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) return { ok: false, message: "Gagal menghapus dompet." };
    return { ok: true, message: `🗑️ Dompet "${data.name}" dihapus.` };
  }

  if (kind === "category") {
    const { data } = await supabase
      .from("categories")
      .select("id, name")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();

    if (!data) return { ok: false, message: "Kategori sudah tidak ada." };

    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) return { ok: false, message: "Gagal menghapus kategori." };
    return { ok: true, message: `🗑️ Kategori "${data.name}" dihapus.` };
  }

  const { data } = await supabase
    .from("budgets")
    .select("id, category_id")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();

  if (!data) return { ok: false, message: "Anggaran sudah tidak ada." };

  const categories = await loadCategoriesForUser(userId);
  const name =
    categories.find((category) => category.id === data.category_id)?.name ?? "kategori";

  const { error } = await supabase
    .from("budgets")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) return { ok: false, message: "Gagal menghapus anggaran." };
  return { ok: true, message: `🗑️ Anggaran "${name}" dihapus.` };
}

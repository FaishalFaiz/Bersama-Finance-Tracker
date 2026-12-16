import "server-only";

import { CATEGORY_ICONS } from "@/lib/constants/categories";
import { matchCategory } from "@/lib/gemini/categorize";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadCategoriesForUser } from "@/lib/telegram/transactions";
import { wibDateKey } from "@/lib/utils/datetime";
import { formatRupiah } from "@/lib/utils/format";
import { checkWalletAllocation } from "@/lib/wallets/allocation";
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

/**
 * Saldo utama = pemasukan − pengeluaran sepanjang waktu. Dompet hanya boleh
 * membagi angka ini, tidak boleh melebihinya.
 */
export async function lifetimeBalance(userId: string): Promise<number> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("transactions")
    .select("type, amount")
    .eq("user_id", userId)
    .eq("status", "confirmed");
  if (error) throw error;

  let balance = 0;
  for (const row of data ?? []) {
    balance += row.type === "income" ? Number(row.amount) : -Number(row.amount);
  }
  return balance;
}

/**
 * Dompet yang dipakai untuk sebuah transaksi: dompet yang disebut pengguna,
 * atau satu-satunya dompet miliknya. `null` berarti transaksi tidak mengubah
 * saldo dompet mana pun (hanya memakai bagian "belum dialokasikan").
 */
export async function resolveWalletForTransaction(
  userId: string,
  hint?: string | null,
): Promise<{ id: string; name: string } | null> {
  const wallets = await loadWallets(userId);
  if (wallets.length === 0) return null;

  const name = hint?.trim();
  if (name) {
    const match = matchWallet(wallets, name);
    return match ? { id: match.id, name: match.name } : null;
  }

  return wallets.length === 1 ? { id: wallets[0].id, name: wallets[0].name } : null;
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

  const saldo = await lifetimeBalance(userId);
  const allocated = wallets.reduce((sum, item) => sum + item.balance, 0);
  const allocation = checkWalletAllocation({
    saldo,
    allocatedByOthers: allocated,
    requested: balance,
  });
  if (!allocation.ok) {
    return { ok: false, message: allocation.message ?? "Saldo dompet melebihi saldo utama." };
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

  if (patch.balance !== undefined) {
    const saldo = await lifetimeBalance(userId);
    const allocatedByOthers = wallets.reduce(
      (sum, item) => (item.id === wallet.id ? sum : sum + item.balance),
      0,
    );
    const allocation = checkWalletAllocation({
      saldo,
      allocatedByOthers,
      requested: patch.balance,
    });
    if (!allocation.ok) {
      return {
        ok: false,
        message: allocation.message ?? "Saldo dompet melebihi saldo utama.",
      };
    }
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

export interface WalletSnapshot {
  /** Saldo utama: pemasukan − pengeluaran sepanjang waktu. */
  saldo: number;
  /** Jumlah saldo semua dompet. */
  allocated: number;
  /** Sisa saldo yang belum dibagi ke dompet mana pun. */
  unallocated: number;
  wallets: Array<{ name: string; balance: number }>;
}

/** Ringkasan saldo utama vs. alokasi dompet, dipakai untuk balasan bot. */
export async function getWalletSnapshot(userId: string): Promise<WalletSnapshot> {
  const [wallets, saldo] = await Promise.all([
    loadWallets(userId),
    lifetimeBalance(userId),
  ]);
  const allocated = wallets.reduce((sum, wallet) => sum + wallet.balance, 0);

  return {
    saldo,
    allocated,
    unallocated: saldo - allocated,
    wallets: wallets.map((wallet) => ({
      name: wallet.name,
      balance: wallet.balance,
    })),
  };
}

/**
 * Memindahkan saldo antar dompet. Total alokasi tidak berubah, jadi operasi ini
 * tidak bisa membuat total dompet melebihi saldo utama — asalkan dompet asal
 * punya dana yang cukup.
 */
export async function transferBetweenWallets(
  userId: string,
  input: { from: string; to: string; amount: number },
): Promise<ManageOutcome> {
  const amount = positiveAmount(input.amount);
  if (!amount) {
    return { ok: false, message: "Nominal transfer tidak valid. Contoh: pindahkan 500rb dari dompet Harian ke dompet Nikah." };
  }

  const wallets = await loadWallets(userId);
  const from = matchWallet(wallets, input.from);
  const to = matchWallet(wallets, input.to);

  if (!from) {
    return { ok: false, message: `Dompet "${input.from}" tidak ditemukan.` };
  }
  if (!to) {
    return { ok: false, message: `Dompet "${input.to}" tidak ditemukan.` };
  }
  if (from.id === to.id) {
    return {
      ok: false,
      message: "Dompet asal dan tujuan sama. Sebutkan dua dompet yang berbeda.",
    };
  }
  if (from.balance < amount) {
    return {
      ok: false,
      message: `Saldo dompet "${from.name}" hanya ${formatRupiah(from.balance)}. Tidak bisa memindahkan ${formatRupiah(amount)}.`,
    };
  }

  const supabase = createAdminClient();
  const { error: fromError } = await supabase
    .from("wallets")
    .update({ balance: from.balance - amount })
    .eq("id", from.id)
    .eq("user_id", userId);
  if (fromError) {
    return { ok: false, message: "Gagal memindahkan saldo. Coba lagi." };
  }

  const { error: toError } = await supabase
    .from("wallets")
    .update({ balance: to.balance + amount })
    .eq("id", to.id)
    .eq("user_id", userId);
  if (toError) {
    // Kembalikan saldo asal supaya tidak ada dana yang hilang.
    await supabase
      .from("wallets")
      .update({ balance: from.balance })
      .eq("id", from.id)
      .eq("user_id", userId);
    return { ok: false, message: "Gagal memindahkan saldo. Coba lagi." };
  }

  return {
    ok: true,
    message: [
      `✅ ${formatRupiah(amount)} dipindahkan dari "${from.name}" ke "${to.name}".`,
      `• ${from.name}: ${formatRupiah(from.balance - amount)}`,
      `• ${to.name}: ${formatRupiah(to.balance + amount)}`,
    ].join("\n"),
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

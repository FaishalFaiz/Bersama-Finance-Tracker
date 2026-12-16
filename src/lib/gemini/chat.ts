import "server-only";

import type { Content, Part } from "@google/genai";
import { getApiKeys, getChatModel, withGeminiFallback } from "@/lib/gemini/client";
import { loadMonthlyReport } from "@/lib/telegram/reports";
import { loadCategoriesForUser } from "@/lib/telegram/transactions";
import {
  createCategory,
  createWallet,
  getCategoryList,
  getWalletSnapshot,
  requestDeleteBudget,
  requestDeleteCategory,
  requestDeleteWallet,
  setBudget,
  transferBetweenWallets,
  updateCategory,
  updateWallet,
  type PendingDelete,
} from "@/lib/telegram/manage";
import { createAdminClient } from "@/lib/supabase/admin";
import { wibDateKey } from "@/lib/utils/datetime";
import {
  currentMonthRange,
  parseMonthArgument,
  previousMonthRange,
  type DateRange,
} from "@/lib/utils/period";
import type { ReportBudget, ReportCategory } from "@/lib/telegram/reports";

/** Which web page the answer maps to; the bot appends the matching link. */
export type WebPage = "dashboard" | "laporan" | "riwayat" | "dompet" | "anggaran";

export type ChatResult =
  | {
      ok: true;
      text: string;
      page: WebPage;
      /** Set when a destructive change waits for a button tap. */
      confirm?: PendingDelete;
    }
  | { ok: false; reason: "unavailable" };

/** How many tool round-trips we allow before giving up. */
const MAX_ROUNDS = 3;

const SYSTEM_PROMPT = `Kamu adalah "Bersama", asisten keuangan pribadi untuk pengguna Indonesia.
Gaya bicara: santai, ramah, singkat (maksimal 8 baris), selalu bahasa Indonesia.

Aturan wajib:
- Untuk pertanyaan tentang keuangan pengguna (laporan, saldo, anggaran, dompet, transaksi,
  kategori, insight, saran hemat), WAJIB panggil tool yang sesuai lebih dulu.
- "Saldo" tanpa kata dompet = pemasukan - pengeluaran bulan itu (pakai get_report).
  "Dompet" = bagian dari saldo utama (pakai get_wallets). Total dompet tidak boleh
  melebihi saldo utama; sisanya disebut "belum dialokasikan".
- Jangan pernah mengarang angka. Kalau data kosong, katakan datanya belum ada.
- Setelah tool mengembalikan data, jawab dengan angka asli dari tool tersebut.
- Tulis nominal sebagai "Rp12.500" (tanpa desimal).
- Jangan pakai markdown (** atau #), jangan pakai tabel, jangan tulis URL.
- Jangan sebut nama tool, JSON, atau istilah teknis.
- Kalau pertanyaannya di luar topik keuangan, arahkan kembali dengan sopan.
- Bila relevan, akhiri dengan saran singkat yang bisa dilakukan besok.

Mengubah data (dompet, kategori, anggaran):
- Pengguna boleh minta perubahan lewat chat: buat/ubah/hapus dompet, kategori, atau anggaran.
  Pakai create_wallet / update_wallet / delete_wallet, create_category / update_category /
  delete_category, set_budget / delete_budget.
- Bila nama yang disebut belum pasti, panggil get_wallets / get_categories / get_budgets
  dulu supaya tidak membuat duplikat.
- "masukkan/tambah 2jt ke dompet X" atau "isi dompet X 2jt" = update_wallet dengan
  add_balance (menambah saldo). "saldo dompet X jadi 2jt" = update_wallet dengan balance.
- "pindahkan/transfer 500rb dari dompet X ke dompet Y" = transfer_wallet. Saldo dompet
  hanya boleh dipindah, tidak boleh melebihi saldo utama.
- "buat/ubah anggaran makan 5jt" = set_budget (membuat atau memperbarui batas bulan itu).
- Tool yang mengubah data mengembalikan field "message"; salin isi field itu apa adanya
  sebagai jawabanmu, tanpa menambah angka, janji, atau langkah lain.
- Tool delete_* hanya meminta konfirmasi tombol: jangan pernah bilang data sudah terhapus.`;

const TOOL_DECLARATIONS = [
  {
    name: "get_report",
    description:
      "Ringkasan satu bulan: total pemasukan, pengeluaran, saldo, jumlah transaksi, pengeluaran per kategori, dan status anggaran.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        period: {
          type: "string",
          description: '"this_month", "last_month", atau bulan tertentu "YYYY-MM".',
        },
      },
    },
  },
  {
    name: "get_budgets",
    description:
      "Daftar anggaran (budget) bulan tertentu beserta batas, terpakai, sisa, dan persentasenya.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        period: {
          type: "string",
          description: '"this_month", "last_month", atau "YYYY-MM".',
        },
      },
    },
  },
  {
    name: "get_top_categories",
    description:
      "Kategori dengan nominal terbesar pada satu bulan, terpisah untuk pengeluaran atau pemasukan.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        period: {
          type: "string",
          description: '"this_month", "last_month", atau "YYYY-MM".',
        },
        type: {
          type: "string",
          enum: ["expense", "income"],
          description: "Jenis transaksi. Default expense.",
        },
        limit: {
          type: "integer",
          description: "Jumlah kategori yang dikembalikan (1-10). Default 5.",
        },
      },
    },
  },
  {
    name: "get_transactions",
    description:
      "Daftar transaksi terbaru pada satu bulan, bisa difilter jenis atau nama kategori.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        period: {
          type: "string",
          description: '"this_month", "last_month", atau "YYYY-MM".',
        },
        type: {
          type: "string",
          enum: ["expense", "income", "all"],
          description: "Jenis transaksi. Default all.",
        },
        category: {
          type: "string",
          description: "Nama kategori persis, mis. 'Transportasi'. Opsional.",
        },
        limit: {
          type: "integer",
          description: "Jumlah transaksi (1-20). Default 5.",
        },
      },
    },
  },
  {
    name: "get_wallets",
    description:
      "Daftar dompet (alokasi dana) pengguna beserta saldo dompet dan deskripsinya. Dompet BUKAN saldo bulanan; untuk saldo bulan ini pakai get_report.",
    parametersJsonSchema: { type: "object", properties: {} },
  },
  {
    name: "get_profile",
    description:
      "Profil pengguna: nama tampilan, tanggal bergabung, jumlah transaksi, jumlah dompet, dan jumlah kategori.",
    parametersJsonSchema: { type: "object", properties: {} },
  },
  {
    name: "get_categories",
    description:
      "Daftar nama kategori milik pengguna (pengeluaran dan/atau pemasukan). Pakai ini sebelum mengubah atau menghapus kategori.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        type: {
          type: "string",
          enum: ["expense", "income", "all"],
          description: "Jenis kategori. Default all.",
        },
      },
    },
  },
  {
    name: "create_wallet",
    description:
      "Membuat dompet (alokasi dana) baru. Contoh permintaan: 'buat dompet Nikah 2 juta'.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Nama dompet, mis. 'Nikah'." },
        balance: {
          type: "number",
          description:
            "Saldo awal dalam rupiah. Default 0. Tidak boleh melebihi saldo utama yang belum dialokasikan.",
        },
        description: {
          type: "string",
          description: "Deskripsi singkat dompet. Opsional.",
        },
      },
      required: ["name"],
    },
  },
  {
    name: "update_wallet",
    description:
      "Mengubah dompet yang sudah ada: ganti nama, ubah saldo, atau tambah/kurangi saldo. Contoh: 'masukkan 2juta ke dompet Nikah' pakai add_balance.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        name: {
          type: "string",
          description: "Nama dompet yang diubah (boleh sebagian).",
        },
        new_name: { type: "string", description: "Nama baru dompet. Opsional." },
        balance: {
          type: "number",
          description:
            "Saldo baru (menggantikan saldo lama). Opsional. Total semua dompet tidak boleh melebihi saldo utama.",
        },
        add_balance: {
          type: "number",
          description:
            "Nominal yang ditambahkan ke saldo (boleh negatif untuk mengurangi). Opsional.",
        },
        description: { type: "string", description: "Deskripsi baru. Opsional." },
      },
      required: ["name"],
    },
  },
  {
    name: "transfer_wallet",
    description:
      "Memindahkan saldo antar dompet milik pengguna. Contoh: 'pindahkan 500rb dari dompet Harian ke dompet Nikah'. Total alokasi tetap, jadi tidak melebihi saldo utama.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        from: { type: "string", description: "Nama dompet asal." },
        to: { type: "string", description: "Nama dompet tujuan." },
        amount: { type: "number", description: "Nominal yang dipindahkan dalam rupiah." },
      },
      required: ["from", "to", "amount"],
    },
  },
  {
    name: "delete_wallet",
    description:
      "Meminta konfirmasi untuk menghapus dompet. Tidak langsung menghapus; pengguna menekan tombol konfirmasi.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Nama dompet yang akan dihapus." },
      },
      required: ["name"],
    },
  },
  {
    name: "create_category",
    description:
      "Membuat kategori baru. Contoh: 'buat kategori Liburan'.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Nama kategori baru." },
        type: {
          type: "string",
          enum: ["expense", "income"],
          description: "Jenis kategori. Default expense.",
        },
      },
      required: ["name"],
    },
  },
  {
    name: "update_category",
    description: "Mengganti nama kategori yang sudah ada.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Nama kategori sekarang." },
        new_name: { type: "string", description: "Nama kategori yang baru." },
        type: {
          type: "string",
          enum: ["expense", "income"],
          description: "Jenis kategori. Default expense.",
        },
      },
      required: ["name", "new_name"],
    },
  },
  {
    name: "delete_category",
    description:
      "Meminta konfirmasi untuk menghapus kategori. Tidak langsung menghapus.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Nama kategori yang akan dihapus." },
        type: {
          type: "string",
          enum: ["expense", "income"],
          description: "Jenis kategori. Default expense.",
        },
      },
      required: ["name"],
    },
  },
  {
    name: "set_budget",
    description:
      "Membuat atau memperbarui anggaran (batas pengeluaran) satu kategori untuk satu bulan. Contoh: 'buat anggaran makan 5 juta'.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        category: {
          type: "string",
          description:
            "Nama kategori pengeluaran, mis. 'Makanan & Minuman' atau 'makan'.",
        },
        amount: {
          type: "number",
          description: "Batas anggaran dalam rupiah.",
        },
        period: {
          type: "string",
          description:
            '"this_month", "last_month", atau "YYYY-MM". Default bulan ini.',
        },
      },
      required: ["category", "amount"],
    },
  },
  {
    name: "delete_budget",
    description: "Meminta konfirmasi untuk menghapus anggaran satu kategori.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        category: { type: "string", description: "Nama kategori anggaran." },
        period: {
          type: "string",
          description:
            '"this_month", "last_month", atau "YYYY-MM". Default bulan ini.',
        },
      },
      required: ["category"],
    },
  },
];

function resolveRange(period?: string): DateRange {
  const value = (period ?? "").trim();
  if (!value) return currentMonthRange();

  const normalized = value.toLowerCase().replace(/[\s-]+/g, "_");
  if (["this_month", "bulan_ini", "sekarang", "ini"].includes(normalized)) {
    return currentMonthRange();
  }
  if (["last_month", "bulan_lalu", "kemarin"].includes(normalized)) {
    return previousMonthRange();
  }

  return parseMonthArgument(value) ?? currentMonthRange();
}

function clamp(value: unknown, min: number, max: number, fallback: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(parsed)));
}

function normalizeType(value: unknown): "expense" | "income" | "all" {
  return value === "income" || value === "expense" ? value : "all";
}

function budgetPayload(budgets: ReportBudget[]) {
  return budgets.map((budget) => ({
    category: budget.name,
    limit: budget.amount,
    spent: budget.spent,
    remaining: budget.amount - budget.spent,
    percent_used:
      budget.amount > 0 ? Math.round((budget.spent / budget.amount) * 100) : 0,
  }));
}

function categoryPayload(categories: ReportCategory[]) {
  return categories.map((category) => ({
    category: category.name,
    amount: category.amount,
  }));
}

interface ToolOutcome {
  page: WebPage;
  payload: Record<string, unknown>;
  /** Deterministic reply text produced by a write tool (overrides the model). */
  message?: string;
  /** Destructive change awaiting a confirmation button. */
  confirm?: PendingDelete;
}

async function getReportTool(userId: string, args: Record<string, unknown>) {
  const range = resolveRange(typeof args.period === "string" ? args.period : undefined);
  const report = await loadMonthlyReport(userId, range);

  return {
    page: "laporan" as WebPage,
    payload: {
      period: report.range.label,
      income: report.income,
      expense: report.expense,
      balance: report.balance,
      transaction_count: report.transactionCount,
      top_expense_categories: categoryPayload(report.categories.slice(0, 5)),
      budgets: budgetPayload(report.budgets),
      total_budget: report.totalBudget,
      total_budget_spent: report.totalBudgetSpent,
    },
  };
}

async function getBudgetsTool(userId: string, args: Record<string, unknown>) {
  const range = resolveRange(typeof args.period === "string" ? args.period : undefined);
  const report = await loadMonthlyReport(userId, range);

  return {
    page: "laporan" as WebPage,
    payload: {
      period: report.range.label,
      has_budgets: report.budgets.length > 0,
      largest_budget: report.budgets[0]?.name ?? null,
      budgets: budgetPayload(report.budgets),
      total_budget: report.totalBudget,
      total_budget_spent: report.totalBudgetSpent,
      total_budget_remaining: report.totalBudget - report.totalBudgetSpent,
    },
  };
}

async function getTopCategoriesTool(userId: string, args: Record<string, unknown>) {
  const range = resolveRange(typeof args.period === "string" ? args.period : undefined);
  const type = args.type === "income" ? "income" : "expense";
  const limit = clamp(args.limit, 1, 10, 5);

  const supabase = createAdminClient();
  const [{ data, error }, categories] = await Promise.all([
    supabase
      .from("transactions")
      .select("type, amount, category_id")
      .eq("user_id", userId)
      .eq("status", "confirmed")
      .eq("type", type)
      .gte("occurred_at", range.start)
      .lt("occurred_at", range.end),
    loadCategoriesForUser(userId),
  ]);

  if (error) throw error;

  const names = new Map(categories.map((category) => [category.id, category.name]));
  const totals = new Map<string, number>();
  for (const row of data ?? []) {
    const name = row.category_id ? (names.get(row.category_id) ?? "Tanpa kategori") : "Tanpa kategori";
    totals.set(name, (totals.get(name) ?? 0) + Number(row.amount));
  }

  const ranked = Array.from(totals, ([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, limit);

  return {
    page: "laporan" as WebPage,
    payload: {
      period: range.label,
      type,
      categories: ranked,
      total: ranked.reduce((sum, row) => sum + row.amount, 0),
    },
  };
}

async function getTransactionsTool(userId: string, args: Record<string, unknown>) {
  const range = resolveRange(typeof args.period === "string" ? args.period : undefined);
  const type = normalizeType(args.type);
  const limit = clamp(args.limit, 1, 20, 5);
  const categoryFilter =
    typeof args.category === "string" && args.category.trim()
      ? args.category.trim().toLowerCase()
      : null;

  const supabase = createAdminClient();
  let query = supabase
    .from("transactions")
    .select("type, amount, merchant, description, category_id, occurred_at")
    .eq("user_id", userId)
    .eq("status", "confirmed")
    .gte("occurred_at", range.start)
    .lt("occurred_at", range.end)
    .order("occurred_at", { ascending: false })
    .limit(categoryFilter ? 50 : limit);

  if (type !== "all") query = query.eq("type", type);

  const [{ data, error }, categories] = await Promise.all([
    query,
    loadCategoriesForUser(userId),
  ]);
  if (error) throw error;

  const names = new Map(categories.map((category) => [category.id, category.name]));
  const rows = (data ?? [])
    .map((row) => ({
      date: wibDateKey(new Date(row.occurred_at)),
      type: row.type,
      amount: Number(row.amount),
      category: row.category_id ? (names.get(row.category_id) ?? "Tanpa kategori") : "Tanpa kategori",
      note: row.merchant?.trim() || row.description?.trim() || null,
    }))
    .filter((row) =>
      categoryFilter ? row.category.toLowerCase().includes(categoryFilter) : true,
    )
    .slice(0, limit);

  return {
    page: "riwayat" as WebPage,
    payload: {
      period: range.label,
      type,
      category_filter: categoryFilter,
      count: rows.length,
      transactions: rows,
    },
  };
}

async function getWalletsTool(userId: string) {
  const snapshot = await getWalletSnapshot(userId);

  return {
    page: "dompet" as WebPage,
    payload: {
      count: snapshot.wallets.length,
      saldo_utama: snapshot.saldo,
      terbagi_ke_dompet: snapshot.allocated,
      belum_dialokasikan: snapshot.unallocated,
      total_balance: snapshot.allocated,
      wallets: snapshot.wallets,
    },
  };
}

async function getProfileTool(userId: string) {
  const supabase = createAdminClient();
  const [profileResult, transactionCount, walletCount, categoryCount] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("display_name, created_at")
        .eq("id", userId)
        .maybeSingle(),
      supabase
        .from("transactions")
        .select("*", { head: true, count: "exact" })
        .eq("user_id", userId)
        .eq("status", "confirmed"),
      supabase
        .from("wallets")
        .select("*", { head: true, count: "exact" })
        .eq("user_id", userId),
      supabase
        .from("categories")
        .select("*", { head: true, count: "exact" })
        .eq("user_id", userId),
    ]);

  if (profileResult.error) throw profileResult.error;

  return {
    page: "dashboard" as WebPage,
    payload: {
      display_name: profileResult.data?.display_name ?? null,
      joined_at: profileResult.data?.created_at
        ? wibDateKey(new Date(profileResult.data.created_at))
        : null,
      total_transactions: transactionCount.count ?? 0,
      total_wallets: walletCount.count ?? 0,
      total_categories: categoryCount.count ?? 0,
    },
  };
}

async function getCategoriesTool(userId: string, args: Record<string, unknown>) {
  const type =
    args.type === "income" ? "income" : args.type === "expense" ? "expense" : undefined;
  const categories = await getCategoryList(userId, type);
  return {
    page: "dompet" as WebPage,
    payload: {
      type: type ?? "all",
      count: categories.length,
      categories,
    },
  };
}

function writeOutcome(
  page: WebPage,
  outcome: { ok: boolean; message: string },
  confirm?: PendingDelete,
): ToolOutcome {
  return {
    page,
    payload: { ok: outcome.ok, message: outcome.message },
    message: outcome.message,
    confirm,
  };
}

async function createWalletTool(userId: string, args: Record<string, unknown>) {
  const outcome = await createWallet(userId, {
    name: String(args.name ?? ""),
    balance: typeof args.balance === "number" ? args.balance : null,
    description: typeof args.description === "string" ? args.description : null,
  });
  return writeOutcome("dompet", outcome);
}

async function updateWalletTool(userId: string, args: Record<string, unknown>) {
  const outcome = await updateWallet(userId, {
    name: String(args.name ?? ""),
    newName: typeof args.new_name === "string" ? args.new_name : null,
    balance: typeof args.balance === "number" ? args.balance : null,
    addBalance: typeof args.add_balance === "number" ? args.add_balance : null,
    description: typeof args.description === "string" ? args.description : null,
  });
  return writeOutcome("dompet", outcome);
}

async function transferWalletTool(userId: string, args: Record<string, unknown>) {
  const amount = Number(args.amount);
  const outcome = await transferBetweenWallets(userId, {
    from: String(args.from ?? ""),
    to: String(args.to ?? ""),
    amount: Number.isFinite(amount) ? amount : 0,
  });
  return writeOutcome("dompet", outcome);
}

async function deleteWalletTool(userId: string, args: Record<string, unknown>) {
  const { outcome, pending } = await requestDeleteWallet(
    userId,
    String(args.name ?? ""),
  );
  return writeOutcome("dompet", outcome, pending);
}

async function createCategoryTool(userId: string, args: Record<string, unknown>) {
  const type = args.type === "income" ? "income" : "expense";
  const outcome = await createCategory(userId, {
    name: String(args.name ?? ""),
    type,
  });
  return writeOutcome("dompet", outcome);
}

async function updateCategoryTool(userId: string, args: Record<string, unknown>) {
  const type = args.type === "income" ? "income" : "expense";
  const outcome = await updateCategory(userId, {
    name: String(args.name ?? ""),
    newName: String(args.new_name ?? ""),
    type,
  });
  return writeOutcome("dompet", outcome);
}

async function deleteCategoryTool(userId: string, args: Record<string, unknown>) {
  const type = args.type === "income" ? "income" : "expense";
  const { outcome, pending } = await requestDeleteCategory(userId, {
    name: String(args.name ?? ""),
    type,
  });
  return writeOutcome("dompet", outcome, pending);
}

async function setBudgetTool(userId: string, args: Record<string, unknown>) {
  const amount = Number(args.amount);
  const outcome = await setBudget(userId, {
    category: String(args.category ?? ""),
    amount: Number.isFinite(amount) ? amount : 0,
    period: typeof args.period === "string" ? args.period : null,
  });
  return writeOutcome("anggaran", outcome);
}

async function deleteBudgetTool(userId: string, args: Record<string, unknown>) {
  const { outcome, pending } = await requestDeleteBudget(userId, {
    category: String(args.category ?? ""),
    period: typeof args.period === "string" ? args.period : null,
  });
  return writeOutcome("anggaran", outcome, pending);
}

async function executeTool(
  name: string,
  args: Record<string, unknown>,
  userId: string,
): Promise<ToolOutcome> {
  switch (name) {
    case "get_report":
      return getReportTool(userId, args);
    case "get_budgets":
      return getBudgetsTool(userId, args);
    case "get_top_categories":
      return getTopCategoriesTool(userId, args);
    case "get_transactions":
      return getTransactionsTool(userId, args);
    case "get_wallets":
      return getWalletsTool(userId);
    case "get_profile":
      return getProfileTool(userId);
    case "get_categories":
      return getCategoriesTool(userId, args);
    case "create_wallet":
      return createWalletTool(userId, args);
    case "update_wallet":
      return updateWalletTool(userId, args);
    case "transfer_wallet":
      return transferWalletTool(userId, args);
    case "delete_wallet":
      return deleteWalletTool(userId, args);
    case "create_category":
      return createCategoryTool(userId, args);
    case "update_category":
      return updateCategoryTool(userId, args);
    case "delete_category":
      return deleteCategoryTool(userId, args);
    case "set_budget":
      return setBudgetTool(userId, args);
    case "delete_budget":
      return deleteBudgetTool(userId, args);
    default:
      return { page: "dashboard", payload: { error: `Tool ${name} tidak dikenal` } };
  }
}

/** Pick the single most relevant page to link after the answer. */
function pickPage(pages: WebPage[]): WebPage {
  const priority: WebPage[] = [
    "anggaran",
    "laporan",
    "riwayat",
    "dompet",
    "dashboard",
  ];
  for (const page of priority) {
    if (pages.includes(page)) return page;
  }
  return "dashboard";
}

/**
 * Answer a natural-language finance question with real data from Supabase.
 * Gemini decides which tool(s) to call, we run them with the service role and
 * feed the result back until the model writes the answer.
 */
export async function askFinanceAssistant(input: {
  userId: string;
  text: string;
  /** Override model (e.g. GEMINI_WRITE_MODEL for write operations). */
  model?: string;
}): Promise<ChatResult> {
  const usedPages: WebPage[] = [];
  const writeMessages: string[] = [];
  let confirm: PendingDelete | undefined;
  let writePage: WebPage | undefined;

  // Pastikan setidaknya satu API key terkonfigurasi sebelum memanggil Gemini.
  const apiKeys = getApiKeys();
  if (apiKeys.length === 0) {
    console.error("[gemini] no GEMINI_API_KEY / GEMINI_API_KEYS configured");
    return {
      ok: false,
      reason: "unavailable",
    };
  }

  const modelName = input.model ?? getChatModel();

  try {
    const answer = await withGeminiFallback(async (client) => {
      const contents: Content[] = [
        { role: "user", parts: [{ text: input.text }] },
      ];

      for (let round = 0; round < MAX_ROUNDS; round += 1) {
        const response = await client.models.generateContent({
          model: modelName,
          contents,
          config: {
            systemInstruction: `${SYSTEM_PROMPT}\n\nTanggal hari ini (WIB): ${wibDateKey()}.`,
            tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
            temperature: 0.3,
            maxOutputTokens: 700,
            abortSignal: AbortSignal.timeout(25_000),
          },
        });

        const calls = response.functionCalls ?? [];
        if (calls.length === 0) {
          return (response.text ?? "").trim();
        }

        // Gemini 3 requires the model turn (with thought signatures) to be
        // echoed back verbatim before we can send function responses.
        const modelContent = response.candidates?.[0]?.content;
        if (modelContent) {
          contents.push(modelContent);
        }

        const responses: Part[] = [];
        for (const call of calls) {
          if (!call.name) continue;
          let outcome: ToolOutcome;
          try {
            outcome = await executeTool(
              call.name,
              (call.args ?? {}) as Record<string, unknown>,
              input.userId,
            );
          } catch (error) {
            console.error("[gemini] tool execution failed", call.name, error);
            outcome = {
              page: "dashboard",
              payload: { error: `Tool ${call.name} gagal dieksekusi` },
              message: `⚠️ Maaf, saya gagal memproses "${call.name}". Coba lagi sebentar.`,
            };
          }
          usedPages.push(outcome.page);

          if (outcome.message) {
            writeMessages.push(outcome.message);
            writePage = outcome.page;
          }
          if (outcome.confirm) {
            confirm = outcome.confirm;
          }

          responses.push({
            functionResponse: {
              name: call.name,
              response: { result: outcome.payload },
            },
          });
        }

        if (responses.length === 0) {
          return (response.text ?? "").trim();
        }

        contents.push({ role: "user", parts: responses });
      }

      return "";
    });

    // Write tools already produced an exact sentence (real numbers), so prefer
    // it over the model's paraphrase to avoid invented figures.
    const text = writeMessages.length > 0 ? writeMessages.join("\n\n") : answer;
    if (!text) return { ok: false, reason: "unavailable" };

    return {
      ok: true,
      text,
      page: writePage ?? pickPage(usedPages),
      confirm,
    };
  } catch (error) {
    console.error("[gemini] finance chat failed", error);
    return { ok: false, reason: "unavailable" };
  }
}

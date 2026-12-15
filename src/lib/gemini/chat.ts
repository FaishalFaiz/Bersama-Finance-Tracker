import "server-only";

import type { Content, Part } from "@google/genai";
import { getChatModel, withGeminiFallback } from "@/lib/gemini/client";
import { loadMonthlyReport } from "@/lib/telegram/reports";
import { loadCategoriesForUser } from "@/lib/telegram/transactions";
import { createAdminClient } from "@/lib/supabase/admin";
import { wibDateKey } from "@/lib/utils/datetime";
import {
  currentMonthRange,
  monthRange,
  parseMonthArgument,
  previousMonthRange,
  type DateRange,
} from "@/lib/utils/period";
import type { ReportBudget, ReportCategory } from "@/lib/telegram/reports";

/** Which web page the answer maps to; the bot appends the matching link. */
export type WebPage = "dashboard" | "laporan" | "riwayat" | "dompet";

export type ChatResult =
  | { ok: true; text: string; page: WebPage }
  | { ok: false; reason: "unavailable" };

/** How many tool round-trips we allow before giving up. */
const MAX_ROUNDS = 3;

const SYSTEM_PROMPT = `Kamu adalah "Bersama", asisten keuangan pribadi untuk pengguna Indonesia.
Gaya bicara: santai, ramah, singkat (maksimal 8 baris), selalu bahasa Indonesia.

Aturan wajib:
- Untuk pertanyaan tentang keuangan pengguna (laporan, saldo, anggaran, dompet, transaksi,
  kategori, insight, saran hemat), WAJIB panggil tool yang sesuai lebih dulu.
- "Saldo" tanpa kata dompet = pemasukan - pengeluaran bulan itu (pakai get_report).
  "Dompet" = alokasi dana pengguna (pakai get_wallets).
- Jangan pernah mengarang angka. Kalau data kosong, katakan datanya belum ada.
- Setelah tool mengembalikan data, jawab dengan angka asli dari tool tersebut.
- Tulis nominal sebagai "Rp12.500" (tanpa desimal).
- Jangan pakai markdown (** atau #), jangan pakai tabel, jangan tulis URL.
- Jangan sebut nama tool, JSON, atau istilah teknis.
- Kalau pertanyaannya di luar topik keuangan, arahkan kembali dengan sopan.
- Bila relevan, akhiri dengan saran singkat yang bisa dilakukan besok.`;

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
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("wallets")
    .select("name, description, balance")
    .eq("user_id", userId)
    .order("sort_order", { ascending: true });
  if (error) throw error;

  const wallets = (data ?? []).map((wallet) => ({
    name: wallet.name,
    description: wallet.description,
    balance: Number(wallet.balance),
  }));

  return {
    page: "dompet" as WebPage,
    payload: {
      count: wallets.length,
      total_balance: wallets.reduce((sum, wallet) => sum + wallet.balance, 0),
      wallets,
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
    default:
      return { page: "dashboard", payload: { error: `Tool ${name} tidak dikenal` } };
  }
}

/** Pick the single most relevant page to link after the answer. */
function pickPage(pages: WebPage[]): WebPage {
  const priority: WebPage[] = ["laporan", "riwayat", "dompet", "dashboard"];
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
}): Promise<ChatResult> {
  const usedPages: WebPage[] = [];

  try {
    const answer = await withGeminiFallback(async (client) => {
      const contents: Content[] = [
        { role: "user", parts: [{ text: input.text }] },
      ];

      for (let round = 0; round < MAX_ROUNDS; round += 1) {
        const response = await client.models.generateContent({
          model: getChatModel(),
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
          const outcome = await executeTool(
            call.name,
            (call.args ?? {}) as Record<string, unknown>,
            input.userId,
          );
          usedPages.push(outcome.page);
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

    if (!answer) return { ok: false, reason: "unavailable" };
    return { ok: true, text: answer, page: pickPage(usedPages) };
  } catch (error) {
    console.error("[gemini] finance chat failed", error);
    return { ok: false, reason: "unavailable" };
  }
}

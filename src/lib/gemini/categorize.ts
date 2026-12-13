import "server-only";

import { getGeminiClient, getGeminiModel } from "@/lib/gemini/client";
import {
  buildCategorizerPrompt,
  CATEGORIZER_RESPONSE_SCHEMA,
  CATEGORIZER_SYSTEM_PROMPT,
} from "@/lib/gemini/prompts";
import { guessCategory } from "@/lib/parsers/transaction";
import { aiCategorizationSchema } from "@/lib/validators/ai";
import type { TransactionType } from "@/types/database";

export interface CategoryOption {
  id: string;
  name: string;
  type: TransactionType;
}

export interface CategorizationOutcome {
  categoryId: string | null;
  categoryName: string | null;
  type: TransactionType;
  merchant: string | null;
  confidence: number;
  source: "rule" | "ai" | "fallback";
  /** Why AI was skipped or failed, for the "dikategorikan otomatis" footnote. */
  degraded?: "quota" | "error" | "invalid";
}

function normalizeName(value: string): string {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

export function matchCategory(
  categories: CategoryOption[],
  name: string | null | undefined,
  type: TransactionType,
): CategoryOption | null {
  if (!name) return null;
  const target = normalizeName(name);
  const pool = categories.filter((category) => category.type === type);

  const exact = pool.find((category) => normalizeName(category.name) === target);
  if (exact) return exact;

  const partial = pool.find((category) => {
    const current = normalizeName(category.name);
    return current.includes(target) || target.includes(current);
  });
  if (partial) return partial;

  return null;
}

function fallbackOutcome(
  input: {
    text: string;
    type: TransactionType;
    merchant: string | null;
    categories: CategoryOption[];
  },
  degraded: CategorizationOutcome["degraded"],
  ruleConfidence = 0.6,
): CategorizationOutcome {
  const hint = guessCategory(input.text, input.type);
  const matched =
    matchCategory(input.categories, hint, input.type) ??
    matchCategory(input.categories, "Lainnya", input.type);

  return {
    categoryId: matched?.id ?? null,
    categoryName: matched?.name ?? null,
    type: input.type,
    merchant: input.merchant,
    confidence: matched ? ruleConfidence : 0.3,
    source: matched ? "rule" : "fallback",
    degraded,
  };
}

function extractJson(raw: string): unknown {
  const trimmed = raw
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error("Gemini did not return JSON");
  }
}

/**
 * Categorize with Gemini, validated by Zod, with rule-based fallbacks.
 * Never throws: the bot must still be able to record a transaction.
 */
export async function categorizeTransaction(input: {
  text: string;
  type: TransactionType;
  typeConfidence: number;
  merchant: string | null;
  categories: CategoryOption[];
  allowAi: boolean;
}): Promise<CategorizationOutcome> {
  const { categories } = input;
  if (categories.length === 0) {
    return {
      categoryId: null,
      categoryName: null,
      type: input.type,
      merchant: input.merchant,
      confidence: 0,
      source: "fallback",
    };
  }

  if (!input.allowAi) {
    return fallbackOutcome(input, "quota");
  }

  const expenseCategories = categories
    .filter((category) => category.type === "expense")
    .map((category) => category.name);
  const incomeCategories = categories
    .filter((category) => category.type === "income")
    .map((category) => category.name);

  try {
    const response = await getGeminiClient().models.generateContent({
      model: getGeminiModel(),
      contents: buildCategorizerPrompt({
        text: input.text,
        type: input.type,
        merchant: input.merchant,
        expenseCategories,
        incomeCategories,
      }),
      config: {
        systemInstruction: CATEGORIZER_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseJsonSchema: CATEGORIZER_RESPONSE_SCHEMA,
        temperature: 0.1,
        maxOutputTokens: 256,
        abortSignal: AbortSignal.timeout(12_000),
      },
    });

    const raw = response.text;
    if (!raw) throw new Error("Empty Gemini response");

    const parsed = aiCategorizationSchema.safeParse(extractJson(raw));
    if (!parsed.success) {
      return fallbackOutcome(input, "invalid");
    }

    const ai = parsed.data;
    // Trust the AI's type only when the text did not state it explicitly.
    const type = input.typeConfidence >= 0.8 ? input.type : ai.type;

    const matched =
      matchCategory(categories, ai.category, type) ??
      matchCategory(categories, guessCategory(input.text, type), type) ??
      matchCategory(categories, "Lainnya", type);

    if (!matched) {
      return fallbackOutcome({ ...input, type }, "invalid");
    }

    return {
      categoryId: matched.id,
      categoryName: matched.name,
      type,
      merchant: ai.merchant?.trim() || input.merchant,
      confidence: ai.confidence,
      source: "ai",
    };
  } catch {
    return fallbackOutcome(input, "error");
  }
}

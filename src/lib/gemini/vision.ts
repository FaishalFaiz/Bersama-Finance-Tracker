import "server-only";

import { getGeminiModel, withGeminiFallback } from "@/lib/gemini/client";
import { extractJson } from "@/lib/gemini/json";
import { matchCategory, type CategoryOption } from "@/lib/gemini/categorize";
import {
  buildReceiptPrompt,
  RECEIPT_RESPONSE_SCHEMA,
  RECEIPT_SYSTEM_PROMPT,
} from "@/lib/gemini/prompts";
import { guessCategory } from "@/lib/parsers/transaction";
import { aiReceiptSchema } from "@/lib/validators/ai";
import { wibDateKey, fromWib } from "@/lib/utils/datetime";
import type { TransactionType } from "@/types/database";

export interface ReceiptOutcome {
  ok: true;
  type: TransactionType;
  amount: number;
  merchant: string | null;
  categoryId: string | null;
  categoryName: string | null;
  occurredAt: Date;
  confidence: number;
  /** true when the date had to fall back to "now". */
  dateGuessed: boolean;
}

export type ReceiptResult =
  | ReceiptOutcome
  | { ok: false; reason: "error" | "invalid" | "no_total" };

function parseReceiptDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (year < 2000 || year > 2100 || month < 0 || month > 11 || day < 1 || day > 31) {
    return null;
  }

  const date = fromWib({ year, month, day, hour: 12 });
  // Reject dates in the future — receipts are always in the past.
  if (date.getTime() > Date.now() + 24 * 60 * 60 * 1000) return null;
  return date;
}

/**
 * Read a receipt photo with Gemini vision. The image only lives in memory for
 * the duration of the request; nothing is uploaded to storage.
 */
export async function extractReceipt(input: {
  base64: string;
  mimeType: string;
  caption?: string;
  categories: CategoryOption[];
}): Promise<ReceiptResult> {
  const { categories } = input;
  const expenseCategories = categories
    .filter((category) => category.type === "expense")
    .map((category) => category.name);
  const incomeCategories = categories
    .filter((category) => category.type === "income")
    .map((category) => category.name);

  try {
    const response = await withGeminiFallback((client) =>
      client.models.generateContent({
        model: getGeminiModel(),
        contents: [
          {
            role: "user",
            parts: [
              { inlineData: { mimeType: input.mimeType, data: input.base64 } },
              {
                text: buildReceiptPrompt({
                  today: wibDateKey(),
                  caption: input.caption,
                  expenseCategories,
                  incomeCategories,
                }),
              },
            ],
          },
        ],
        config: {
          systemInstruction: RECEIPT_SYSTEM_PROMPT,
          responseMimeType: "application/json",
          responseJsonSchema: RECEIPT_RESPONSE_SCHEMA,
          temperature: 0.1,
          maxOutputTokens: 320,
          abortSignal: AbortSignal.timeout(20_000),
        },
      }),
    );

    const raw = response.text;
    if (!raw) return { ok: false, reason: "error" };

    const parsed = aiReceiptSchema.safeParse(extractJson(raw));
    if (!parsed.success) return { ok: false, reason: "invalid" };

    const receipt = parsed.data;
    // Reject junk: a model that cannot read the photo tends to invent Rp 1.
    if (receipt.confidence < 0.4 || receipt.total < 100) {
      return { ok: false, reason: "invalid" };
    }
    const category =
      matchCategory(categories, receipt.category, receipt.type) ??
      matchCategory(
        categories,
        guessCategory(
          `${receipt.merchant ?? ""} ${receipt.category}`,
          receipt.type,
        ),
        receipt.type,
      ) ??
      matchCategory(categories, "Lainnya", receipt.type);

    const parsedDate = parseReceiptDate(receipt.date);

    return {
      ok: true,
      type: receipt.type,
      amount: receipt.total,
      merchant: receipt.merchant?.trim() || null,
      categoryId: category?.id ?? null,
      categoryName: category?.name ?? null,
      occurredAt: parsedDate ?? new Date(),
      confidence: receipt.confidence,
      dateGuessed: parsedDate === null,
    };
  } catch {
    return { ok: false, reason: "error" };
  }
}

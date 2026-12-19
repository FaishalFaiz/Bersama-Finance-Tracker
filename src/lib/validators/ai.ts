import { z } from "zod";

/** Structured output contract for the Gemini categorizer. */
export const aiCategorizationSchema = z.object({
  type: z.enum(["income", "expense"]),
  category: z.string().trim().min(1).max(80),
  merchant: z.string().trim().max(120).nullish(),
  confidence: z.number().min(0).max(1),
});

export type AiCategorization = z.infer<typeof aiCategorizationSchema>;

/**
 * Structured output contract for receipt photos. The model must return the
 * grand total, an optional ISO date ("" when unreadable) and a category from
 * the user's own list.
 */
export const aiReceiptSchema = z.object({
  type: z.enum(["income", "expense"]),
  merchant: z.string().trim().max(120).nullish(),
  total: z.number().int().positive().max(1_000_000_000),
  date: z
    .string()
    .trim()
    .regex(/^$|^\d{4}-\d{2}-\d{2}$/, "Tanggal harus YYYY-MM-DD"),
  category: z.string().trim().min(1).max(80),
  confidence: z.number().min(0).max(1),
});

export type AiReceipt = z.infer<typeof aiReceiptSchema>;

/**
 * Contract for Telegram voice-note transcription. `gemini-transcribe-1` only
 * returns plain text (it does not support JSON mode or developer instructions),
 * so the text is validated as a bounded string.
 */
export const aiTranscriptSchema = z.string().trim().max(1000);

export type AiTranscript = z.infer<typeof aiTranscriptSchema>;

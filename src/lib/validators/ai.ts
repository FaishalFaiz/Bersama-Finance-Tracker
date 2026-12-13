import { z } from "zod";

/** Structured output contract for the Gemini categorizer. */
export const aiCategorizationSchema = z.object({
  type: z.enum(["income", "expense"]),
  category: z.string().trim().min(1).max(80),
  merchant: z.string().trim().max(120).nullish(),
  confidence: z.number().min(0).max(1),
});

export type AiCategorization = z.infer<typeof aiCategorizationSchema>;

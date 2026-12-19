import "server-only";

import { getTranscribeModel, withGeminiFallback } from "@/lib/gemini/client";
import { TRANSCRIBE_PROMPT } from "@/lib/gemini/prompts";
import { aiTranscriptSchema } from "@/lib/validators/ai";

export type TranscribeResult =
  { ok: true; transcript: string } | { ok: false; reason: "error" | "invalid" | "empty" };

/**
 * Transcribe a Telegram voice note with Gemini. The audio only lives in memory
 * for the duration of the request; no file is stored anywhere.
 *
 * `gemini-transcribe-1` is a dedicated transcription model: it returns plain
 * text and rejects developer instructions / JSON mode, so the prompt goes in
 * the user turn and the result is validated as a bounded string.
 */
export async function transcribeVoice(input: {
  base64: string;
  mimeType: string;
}): Promise<TranscribeResult> {
  try {
    // `gemini-transcribe-1` is only available on the v1beta endpoint; the SDK
    // defaults to v1 and would return 404 "model is not found".
    const response = await withGeminiFallback(
      (client) =>
        client.models.generateContent({
          model: getTranscribeModel(),
          contents: [
            {
              role: "user",
              parts: [
                { inlineData: { mimeType: input.mimeType, data: input.base64 } },
                { text: TRANSCRIBE_PROMPT },
              ],
            },
          ],
          config: {
            temperature: 0,
            maxOutputTokens: 512,
            abortSignal: AbortSignal.timeout(45_000),
          },
        }),
      { apiVersion: "v1beta" },
    );

    // Read parts directly: `response.text` concatenates them but logs a warning
    // because transcription responses include a non-text audioTranscription part.
    const parts = response.candidates?.[0]?.content?.parts ?? [];
    const raw = parts
      .map((part) => (typeof part.text === "string" ? part.text : ""))
      .join("")
      .trim();
    if (!raw) return { ok: false, reason: "error" };

    const parsed = aiTranscriptSchema.safeParse(raw);
    if (!parsed.success) return { ok: false, reason: "invalid" };

    const transcript = parsed.data.trim();
    if (!transcript) return { ok: false, reason: "empty" };

    return { ok: true, transcript };
  } catch (error) {
    console.error("[gemini] transcribeVoice failed", error);
    return { ok: false, reason: "error" };
  }
}

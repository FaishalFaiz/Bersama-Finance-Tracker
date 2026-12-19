import "server-only";

import { GoogleGenAI } from "@google/genai";

let cachedClients: GoogleGenAI[] | null = null;
let cachedBetaClients: GoogleGenAI[] | null = null;
let currentKeyIndex = 0;

/**
 * Parse API keys from env. Supports:
 * - GEMINI_API_KEYS (comma-separated, preferred)
 * - GEMINI_API_KEY (single key, backward compatible)
 */
export function getApiKeys(): string[] {
  const multi = process.env.GEMINI_API_KEYS;
  if (multi) {
    return multi
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);
  }
  const single = process.env.GEMINI_API_KEY;
  if (single) {
    // Bisa berupa satu key atau beberapa key dipisahkan koma
    return single
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);
  }
  return [];
}

/**
 * Get all Gemini clients (lazy init).
 * Some models (e.g. `gemini-transcribe-1`) only exist on the `v1beta` API, so
 * callers can request a separate client pool for that API version.
 */
function getAllClients(apiVersion?: "v1beta"): GoogleGenAI[] {
  if (apiVersion === "v1beta") {
    if (cachedBetaClients) return cachedBetaClients;

    const keys = getApiKeys();
    if (keys.length === 0) {
      throw new Error("GEMINI_API_KEY or GEMINI_API_KEYS is not configured");
    }

    cachedBetaClients = keys.map((key) => new GoogleGenAI({ apiKey: key, apiVersion }));
    return cachedBetaClients;
  }

  if (cachedClients) return cachedClients;

  const keys = getApiKeys();
  if (keys.length === 0) {
    throw new Error("GEMINI_API_KEY or GEMINI_API_KEYS is not configured");
  }

  cachedClients = keys.map((key) => new GoogleGenAI({ apiKey: key }));
  return cachedClients;
}

/**
 * Get a Gemini client with automatic fallback.
 * Rotates to next key on 429 (quota exceeded) or other retryable errors.
 */
export function getGeminiClient(): GoogleGenAI {
  const clients = getAllClients();
  return clients[currentKeyIndex % clients.length];
}

/**
 * Call a Gemini operation with automatic fallback across API keys.
 * Tries each key until one succeeds or all exhausted.
 */
export async function withGeminiFallback<T>(
  operation: (client: GoogleGenAI) => Promise<T>,
  options: { apiVersion?: "v1beta" } = {},
): Promise<T> {
  const clients = getAllClients(options.apiVersion);
  let lastError: Error | null = null;

  for (let i = 0; i < clients.length; i++) {
    const client = clients[(currentKeyIndex + i) % clients.length];
    try {
      const result = await operation(client);
      // Success: rotate to this key for next call
      currentKeyIndex = (currentKeyIndex + i) % clients.length;
      return result;
    } catch (error) {
      lastError = error as Error;
      const msg = (error as Error).message?.toLowerCase() ?? "";
      // Invalid API key (401) won't be fixed by trying the same key again;
      // throw immediately so the caller can show a clear message.
      if (msg.includes("401") || msg.includes("unauthenticated")) {
        throw error;
      }
      // Rotate the key when this one is exhausted, blocked, or rate limited.
      if (
        msg.includes("429") ||
        msg.includes("quota") ||
        msg.includes("resource_exhausted") ||
        msg.includes("resource exhausted") ||
        msg.includes("rate limit") ||
        msg.includes("exhausted") ||
        msg.includes("403") ||
        msg.includes("permission denied") ||
        msg.includes("api key")
      ) {
        continue; // try next key
      }
      // Non-retryable error: throw immediately
      throw error;
    }
  }

  // All keys exhausted
  throw lastError ?? new Error("All Gemini API keys exhausted");
}

export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
}

export function getChatModel(): string {
  // Gemini 1.5 models are retired; default to the same model as the rest of
  // the bot unless the deployment overrides it explicitly.
  return process.env.GEMINI_CHAT_MODEL || getGeminiModel();
}

/** Model untuk operasi tulis (dompet/kategori/anggaran). Default sama dengan
 * chat model, atau bisa di-override via GEMINI_WRITE_MODEL (mis. gemini-3.8-flash). */
export function getWriteModel(): string {
  return process.env.GEMINI_WRITE_MODEL || getChatModel();
}

/** Model khusus transkripsi voice note Telegram (tidak ikut model chat). */
export function getTranscribeModel(): string {
  return process.env.GEMINI_TRANSCRIBE_MODEL || "gemini-transcribe-1";
}

/** Daily AI request budget per user (env override friendly). */
export function getDailyAiLimit(): number {
  const parsed = Number(process.env.AI_DAILY_LIMIT);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 40;
}

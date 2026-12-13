import "server-only";

import { GoogleGenAI } from "@google/genai";

let cached: GoogleGenAI | null = null;

/** Lazily create one Gemini client per server instance. */
export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }
  cached ??= new GoogleGenAI({ apiKey });
  return cached;
}

export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
}

/** Daily AI request budget per user (env override friendly). */
export function getDailyAiLimit(): number {
  const parsed = Number(process.env.AI_DAILY_LIMIT);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 40;
}

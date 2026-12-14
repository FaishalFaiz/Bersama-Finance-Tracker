import "server-only";

import { getTelegramFile, telegramFileUrl } from "@/lib/telegram/client";

/**
 * Receipt photos are processed entirely in memory: downloaded, sent to Gemini
 * and dropped. Nothing is written to disk or to Supabase storage.
 */
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // Telegram caps bot downloads at 20 MB.

export type PhotoDownload =
  | { status: "ok"; base64: string; mimeType: string; bytes: number }
  | { status: "too_large" }
  | { status: "failed" };

function sniffMimeType(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer, 0, 4);
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return "image/png";
  if (bytes[0] === 0x52 && bytes[1] === 0x49) return "image/webp"; // RIFF
  return "image/jpeg";
}

/** Download the largest available size of a Telegram photo into memory. */
export async function downloadTelegramPhoto(
  photos: { file_id: string; file_size?: number }[],
): Promise<PhotoDownload> {
  const largest = [...photos].sort(
    (a, b) => (b.file_size ?? 0) - (a.file_size ?? 0),
  )[0];
  if (!largest) return { status: "failed" };
  if ((largest.file_size ?? 0) > MAX_PHOTO_BYTES) return { status: "too_large" };

  try {
    const file = await getTelegramFile(largest.file_id);
    if (!file.file_path) return { status: "failed" };
    if ((file.file_size ?? 0) > MAX_PHOTO_BYTES) return { status: "too_large" };

    const response = await fetch(telegramFileUrl(file.file_path), {
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) return { status: "failed" };

    const buffer = await response.arrayBuffer();
    if (buffer.byteLength === 0) return { status: "failed" };
    if (buffer.byteLength > MAX_PHOTO_BYTES) return { status: "too_large" };

    return {
      status: "ok",
      base64: Buffer.from(buffer).toString("base64"),
      mimeType: sniffMimeType(buffer),
      bytes: buffer.byteLength,
    };
  } catch {
    return { status: "failed" };
  }
}

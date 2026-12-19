import "server-only";

import { getTelegramFile, telegramFileUrl } from "@/lib/telegram/client";

/**
 * Voice notes are processed entirely in memory: downloaded, sent to Gemini for
 * transcription and dropped. Nothing is written to disk or to Supabase storage.
 */
export const MAX_VOICE_DURATION_SECONDS = 60;
export const MAX_VOICE_BYTES = 5 * 1024 * 1024; // Telegram caps bot downloads at 20 MB.

export interface TelegramVoiceInput {
  file_id: string;
  duration: number;
  mime_type?: string;
  file_size?: number;
}

export type VoiceDownload =
  | { status: "ok"; base64: string; mimeType: string; bytes: number }
  | { status: "too_long" }
  | { status: "too_large" }
  | { status: "failed" };

function sniffAudioMimeType(buffer: ArrayBuffer, declared?: string): string {
  const bytes = new Uint8Array(buffer, 0, 4);
  // OggS — format standar voice note Telegram (OGG/Opus).
  if (bytes[0] === 0x4f && bytes[1] === 0x67 && bytes[2] === 0x67 && bytes[3] === 0x53) {
    return "audio/ogg";
  }
  // ID3 atau MPEG frame header.
  if (
    (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) ||
    (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)
  ) {
    return "audio/mpeg";
  }
  // RIFF (WAV).
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) {
    return "audio/wav";
  }
  // ftyp (M4A/MP4).
  if (bytes[0] === 0x66 && bytes[1] === 0x74 && bytes[2] === 0x79 && bytes[3] === 0x70) {
    return "audio/mp4";
  }
  if (declared && /^audio\/[\w.+-]+$/i.test(declared)) {
    return declared.toLowerCase();
  }
  return "audio/ogg";
}

/** Download a Telegram voice note into memory after enforcing duration/size caps. */
export async function downloadTelegramVoice(
  voice: TelegramVoiceInput,
): Promise<VoiceDownload> {
  if (voice.duration > MAX_VOICE_DURATION_SECONDS) return { status: "too_long" };
  if ((voice.file_size ?? 0) > MAX_VOICE_BYTES) return { status: "too_large" };

  try {
    const file = await getTelegramFile(voice.file_id);
    if (!file.file_path) return { status: "failed" };
    if ((file.file_size ?? 0) > MAX_VOICE_BYTES) return { status: "too_large" };

    const response = await fetch(telegramFileUrl(file.file_path), {
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) return { status: "failed" };

    const buffer = await response.arrayBuffer();
    if (buffer.byteLength === 0) return { status: "failed" };
    if (buffer.byteLength > MAX_VOICE_BYTES) return { status: "too_large" };

    return {
      status: "ok",
      base64: Buffer.from(buffer).toString("base64"),
      mimeType: sniffAudioMimeType(buffer, voice.mime_type),
      bytes: buffer.byteLength,
    };
  } catch {
    return { status: "failed" };
  }
}

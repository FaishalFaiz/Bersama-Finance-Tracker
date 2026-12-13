import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { handleUpdate } from "@/lib/telegram/handle-update";
import { telegramUpdateSchema } from "@/lib/validators/telegram";

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

function secretMatches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Insert the update id into processed_updates.
 * Returns false when Telegram re-delivers an update we already saw.
 */
async function markProcessed(updateId: number): Promise<boolean> {
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("processed_updates")
    .insert({ channel: "telegram", external_update_id: String(updateId) });

  if (!error) return true;
  if (error.code === "23505") return false;
  throw error;
}

export async function POST(request: NextRequest) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret) {
    return errorResponse(
      "webhook_secret_missing",
      "TELEGRAM_WEBHOOK_SECRET is not configured",
      500,
    );
  }

  const provided = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
  if (!secretMatches(provided, secret)) {
    return errorResponse("unauthorized", "Invalid webhook secret", 401);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return errorResponse("invalid_json", "Request body is not valid JSON", 400);
  }

  const parsed = telegramUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    // Acknowledge so Telegram does not retry an update we cannot understand.
    return NextResponse.json({ ok: true, ignored: true });
  }

  const update = parsed.data;

  let isNew: boolean;
  try {
    isNew = await markProcessed(update.update_id);
  } catch (error) {
    console.error("[telegram] failed to record update id", update.update_id, error);
    return errorResponse("storage_failed", "Could not record update", 500);
  }

  if (!isNew) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  try {
    await handleUpdate(update);
  } catch (error) {
    // Always 200 after dedupe: a Telegram retry cannot succeed either.
    console.error("[telegram] failed to handle update", update.update_id, error);
  }

  return NextResponse.json({ ok: true });
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "bersama-telegram-webhook",
    bot: process.env.TELEGRAM_BOT_USERNAME ?? null,
  });
}

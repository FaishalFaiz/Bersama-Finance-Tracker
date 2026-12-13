import "server-only";

import { handleCallback } from "@/lib/telegram/handle-callback";
import { handleMessage } from "@/lib/telegram/handle-message";
import type { TelegramUpdate } from "@/lib/telegram/types";

/** Route an update to the right handler. Errors bubble up to the webhook. */
export async function handleUpdate(update: TelegramUpdate): Promise<void> {
  if (update.callback_query) {
    await handleCallback(update.callback_query);
    return;
  }

  if (update.message) {
    await handleMessage(update.message);
  }
}

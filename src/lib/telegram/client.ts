import "server-only";

const API_BASE = "https://api.telegram.org";

export interface InlineKeyboardButton {
  text: string;
  callback_data?: string;
  url?: string;
}

export type InlineKeyboard = InlineKeyboardButton[][];

export class TelegramApiError extends Error {
  code?: number;

  constructor(message: string, code?: number) {
    super(message);
    this.name = "TelegramApiError";
    this.code = code;
  }
}

function botToken(): string {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new TelegramApiError("TELEGRAM_BOT_TOKEN is not configured");
  return token;
}

async function call<T>(method: string, payload: Record<string, unknown>): Promise<T> {
  const response = await fetch(`${API_BASE}/bot${botToken()}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const json = (await response.json()) as {
    ok: boolean;
    result?: T;
    description?: string;
    error_code?: number;
  };

  if (!json.ok) {
    throw new TelegramApiError(
      json.description ?? `Telegram ${method} failed`,
      json.error_code,
    );
  }

  return json.result as T;
}

function isNotModified(error: unknown): boolean {
  return (
    error instanceof TelegramApiError &&
    typeof error.message === "string" &&
    error.message.toLowerCase().includes("message is not modified")
  );
}

export async function sendMessage(
  chatId: number | string,
  text: string,
  keyboard?: InlineKeyboard,
): Promise<number> {
  const message = await call<{ message_id: number }>("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true },
    ...(keyboard ? { reply_markup: { inline_keyboard: keyboard } } : {}),
  });
  return message.message_id;
}

export async function editMessageText(
  chatId: number | string,
  messageId: number,
  text: string,
  keyboard?: InlineKeyboard,
): Promise<void> {
  try {
    await call("editMessageText", {
      chat_id: chatId,
      message_id: messageId,
      text,
      parse_mode: "HTML",
      link_preview_options: { is_disabled: true },
      ...(keyboard ? { reply_markup: { inline_keyboard: keyboard } } : {}),
    });
  } catch (error) {
    if (isNotModified(error)) return;
    throw error;
  }
}

export async function answerCallbackQuery(
  callbackQueryId: string,
  text?: string,
  showAlert = false,
): Promise<void> {
  await call("answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    ...(text ? { text } : {}),
    show_alert: showAlert,
  });
}

export function isPrivateChat(chatType: string): boolean {
  return chatType === "private";
}

/** Resolve a Telegram file_id to a temporary download path. */
export async function getTelegramFile(
  fileId: string,
): Promise<{ file_path?: string; file_size?: number }> {
  return call<{ file_path?: string; file_size?: number }>("getFile", {
    file_id: fileId,
  });
}

/** Direct download URL for a resolved file path (contains the bot token). */
export function telegramFileUrl(filePath: string): string {
  return `${API_BASE}/file/bot${botToken()}/${filePath}`;
}

import "server-only";

import { categorizeTransaction, matchCategory } from "@/lib/gemini/categorize";
import { extractReceipt } from "@/lib/gemini/vision";
import { parseTransactionText } from "@/lib/parsers/transaction";
import { findLinkedAccount, linkTelegramAccount, unlinkTelegramAccount } from "@/lib/telegram/accounts";
import { sendMessage } from "@/lib/telegram/client";
import { previewKeyboard } from "@/lib/telegram/keyboards";
import {
  draftMessage,
  GENERIC_ERROR_MESSAGE,
  helpMessage,
  LINK_INVALID_MESSAGE,
  LINK_TAKEN_MESSAGE,
  linkSuccessMessage,
  notUnderstoodMessage,
  PHOTO_FAILED_MESSAGE,
  PHOTO_TOO_LARGE_MESSAGE,
  quotaExhaustedMessage,
  rateLimitedMessage,
  reportMessage,
  REPORT_USAGE_MESSAGE,
  savedMessage,
  startLinkedMessage,
  summaryMessage,
  UNDO_EMPTY_MESSAGE,
  undoSuccessMessage,
  UNLINK_EMPTY_MESSAGE,
  unlinkSuccessMessage,
  unlinkedMessage,
} from "@/lib/telegram/messages";
import { downloadTelegramPhoto } from "@/lib/telegram/photo";
import { tryConsumeAiQuota } from "@/lib/telegram/quota";
import { checkChatRateLimit } from "@/lib/telegram/rate-limit";
import { loadMonthlyReport } from "@/lib/telegram/reports";
import {
  categoryName,
  createConfirmedTransaction,
  createPendingTransaction,
  deleteLastTelegramTransaction,
  loadCategoriesForUser,
  monthlySummary,
} from "@/lib/telegram/transactions";
import { getDailyAiLimit } from "@/lib/gemini/client";
import { currentMonthRange, parseMonthArgument } from "@/lib/utils/period";
import type { TelegramMessage } from "@/lib/telegram/types";

function botUsername(): string {
  return process.env.TELEGRAM_BOT_USERNAME ?? "BersamaFinanceBot";
}

export async function handleMessage(message: TelegramMessage): Promise<void> {
  const from = message.from;
  if (!from || from.is_bot) return;
  if (message.chat.type !== "private") return;

  if (message.photo?.length) {
    await handlePhotoMessage(message, from.id);
    return;
  }

  const text = (message.text ?? "").trim();
  if (!text) return;

  if (text.startsWith("/")) {
    await handleCommand(text, message, from.id);
    return;
  }

  const account = await findLinkedAccount(from.id);
  if (!account) {
    await sendMessage(message.chat.id, unlinkedMessage(botUsername()));
    return;
  }

  const parsed = parseTransactionText(text);
  if (!parsed) {
    await sendMessage(message.chat.id, notUnderstoodMessage());
    return;
  }

  const categories = await loadCategoriesForUser(account.userId);

  // ── Fast path ──────────────────────────────────────────────────────────
  // "makan 34K" / "gaji 5jt": explicit amount, a clear expense/income
  // keyword, and a category the heuristic rules already recognise. No AI
  // call, no confirmation keyboard — save immediately and reply with the
  // receipt. Ambiguous input still goes through the slow path below.
  const explicitAmount =
    parsed.amountMatch.hasUnit || parsed.amount >= 1_000;
  const simpleCategory =
    explicitAmount &&
    (parsed.typeConfidence >= 0.8 || parsed.type === "expense") &&
    parsed.categoryHint
      ? matchCategory(categories, parsed.categoryHint, parsed.type)
      : null;

  if (simpleCategory && simpleCategory.name !== "Lainnya") {
    const saved = await createConfirmedTransaction({
      userId: account.userId,
      type: parsed.type,
      amount: parsed.amount,
      categoryId: simpleCategory.id,
      merchant: parsed.merchant,
      description: parsed.description,
      occurredAt: parsed.occurredAt,
      rawInput: text,
      chatId: message.chat.id,
      messageId: message.message_id,
      aiConfidence: null,
    });

    const summary = await monthlySummary(account.userId);
    await sendMessage(
      message.chat.id,
      savedMessage({
        type: saved.type,
        amount: Number(saved.amount),
        categoryName: simpleCategory.name,
        occurredAt: new Date(saved.occurred_at),
        balance: summary.balance,
      }),
    );
    return;
  }

  // ── Slow path: AI categorisation + confirmation keyboard ───────────────
  const allowAi = await tryConsumeAiQuota(account.userId);

  const outcome = await categorizeTransaction({
    text,
    type: parsed.type,
    typeConfidence: parsed.typeConfidence,
    merchant: parsed.merchant,
    categories,
    allowAi,
  });

  const transaction = await createPendingTransaction({
    userId: account.userId,
    type: outcome.type,
    amount: parsed.amount,
    categoryId: outcome.categoryId,
    merchant: outcome.merchant,
    description: parsed.description,
    occurredAt: parsed.occurredAt,
    rawInput: text,
    chatId: message.chat.id,
    messageId: message.message_id,
    aiConfidence: outcome.source === "ai" ? outcome.confidence : null,
  });

  await sendMessage(
    message.chat.id,
    draftMessage({
      type: transaction.type,
      amount: Number(transaction.amount),
      categoryName: outcome.categoryName,
      merchant: outcome.merchant as string | null,
      description: transaction.description,
      occurredAt: new Date(transaction.occurred_at),
      confidence: outcome.confidence,
      source: outcome.source,
      degraded: outcome.degraded,
    }),
    previewKeyboard(transaction.id),
  );
}

async function handlePhotoMessage(
  message: TelegramMessage,
  telegramUserId: number,
): Promise<void> {
  const chatId = message.chat.id;

  const account = await findLinkedAccount(telegramUserId);
  if (!account) {
    await sendMessage(chatId, unlinkedMessage(botUsername()));
    return;
  }

  const rate = checkChatRateLimit(chatId);
  if (!rate.allowed) {
    await sendMessage(chatId, rateLimitedMessage(rate.retryAfterMs));
    return;
  }

  // Receipts live in memory only: download → Gemini → discard. No storage row.
  const download = await downloadTelegramPhoto(message.photo ?? []);
  if (download.status === "too_large") {
    await sendMessage(chatId, PHOTO_TOO_LARGE_MESSAGE);
    return;
  }
  if (download.status === "failed") {
    await sendMessage(chatId, PHOTO_FAILED_MESSAGE);
    return;
  }

  const allowAi = await tryConsumeAiQuota(account.userId);
  if (!allowAi) {
    await sendMessage(chatId, quotaExhaustedMessage(getDailyAiLimit()));
    return;
  }

  const categories = await loadCategoriesForUser(account.userId);
  const receipt = await extractReceipt({
    base64: download.base64,
    mimeType: download.mimeType,
    caption: message.caption?.trim() || undefined,
    categories,
  });

  if (!receipt.ok) {
    await sendMessage(chatId, PHOTO_FAILED_MESSAGE);
    return;
  }

  // Auto-confirm jika confidence cukup tinggi (>= 0.8)
  if (receipt.confidence >= 0.8) {
    const transaction = await createConfirmedTransaction({
      userId: account.userId,
      type: receipt.type,
      amount: receipt.amount,
      categoryId: receipt.categoryId,
      merchant: receipt.merchant,
      description: message.caption?.trim().slice(0, 120) || "Foto struk",
      occurredAt: receipt.occurredAt,
      rawInput: message.caption?.trim() || "[foto struk]",
      chatId,
      messageId: message.message_id,
      aiConfidence: receipt.confidence,
      source: "photo",
    });

    await sendMessage(
      chatId,
      savedMessage({
        type: transaction.type,
        amount: Number(transaction.amount),
        categoryName: receipt.categoryName,
        merchant: receipt.merchant,
        description: transaction.description,
        occurredAt: new Date(transaction.occurred_at),
        balance: (await monthlySummary(account.userId)).balance,
      }),
    );
    return;
  }

  // Di bawah ambang bawah → pending + preview keyboard (lalu konfirmasi)
  const transaction = await createPendingTransaction({
    userId: account.userId,
    type: receipt.type,
    amount: receipt.amount,
    categoryId: receipt.categoryId,
    merchant: receipt.merchant as string | null,
    description: message.caption?.trim().slice(0, 120) || "Foto struk",
    occurredAt: receipt.occurredAt,
    rawInput: message.caption?.trim() || "[foto struk]",
    chatId,
    messageId: message.message_id,
    aiConfidence: receipt.confidence,
    source: "photo",
  });

  await sendMessage(
    chatId,
    draftMessage({
      type: transaction.type,
      amount: Number(transaction.amount),
      categoryName: receipt.categoryName,
      merchant: receipt.merchant as string | null,
      description: transaction.description,
      occurredAt: new Date(transaction.occurred_at),
      confidence: receipt.confidence,
      source: "ai",
      fromPhoto: true,
      dateGuessed: receipt.dateGuessed,
    }),
    previewKeyboard(transaction.id),
  );
}

async function handleCommand(
  text: string,
  message: TelegramMessage,
  telegramUserId: number,
): Promise<void> {
  const [rawCommand, ...rest] = text.split(/\s+/);
  const command = rawCommand.split("@")[0].toLowerCase();
  const argument = rest.join(" ").trim();

  if (command === "/start") {
    await handleStart(message, telegramUserId, argument);
    return;
  }

  if (command === "/help") {
    await sendMessage(message.chat.id, helpMessage(botUsername()));
    return;
  }

  if (command === "/putus" || command === "/unlink") {
    const result = await unlinkTelegramAccount(telegramUserId);
    await sendMessage(
      message.chat.id,
      result.status === "unlinked"
        ? unlinkSuccessMessage(result.displayName)
        : UNLINK_EMPTY_MESSAGE,
    );
    return;
  }

  if (command === "/ringkasan") {
    const account = await findLinkedAccount(telegramUserId);
    if (!account) {
      await sendMessage(message.chat.id, unlinkedMessage(botUsername()));
      return;
    }

    try {
      const report = await loadMonthlyReport(account.userId, currentMonthRange());
      await sendMessage(message.chat.id, summaryMessage(report));
    } catch (error) {
      console.error("[telegram] /ringkasan failed", account.userId, error);
      await sendMessage(message.chat.id, GENERIC_ERROR_MESSAGE);
    }
    return;
  }

  if (command === "/laporan") {
    const account = await findLinkedAccount(telegramUserId);
    if (!account) {
      await sendMessage(message.chat.id, unlinkedMessage(botUsername()));
      return;
    }

    const range = parseMonthArgument(argument);
    if (!range) {
      await sendMessage(message.chat.id, REPORT_USAGE_MESSAGE);
      return;
    }

    try {
      const report = await loadMonthlyReport(account.userId, range);
      await sendMessage(message.chat.id, reportMessage(report));
    } catch (error) {
      console.error("[telegram] /laporan failed", account.userId, error);
      await sendMessage(message.chat.id, GENERIC_ERROR_MESSAGE);
    }
    return;
  }

  if (command === "/undo") {
    const account = await findLinkedAccount(telegramUserId);
    if (!account) {
      await sendMessage(message.chat.id, unlinkedMessage(botUsername()));
      return;
    }

    const removed = await deleteLastTelegramTransaction(account.userId);
    if (!removed) {
      await sendMessage(message.chat.id, UNDO_EMPTY_MESSAGE);
      return;
    }

    const name = await categoryName(account.userId, removed.category_id);
    await sendMessage(
      message.chat.id,
      undoSuccessMessage({
        type: removed.type,
        amount: Number(removed.amount),
        categoryName: name,
      }),
    );
    return;
  }

  await sendMessage(
    message.chat.id,
    "Perintah tidak dikenal. Ketik /help untuk melihat daftar perintah.",
  );
}

async function handleStart(
  message: TelegramMessage,
  telegramUserId: number,
  argument: string,
): Promise<void> {
  if (argument) {
    const result = await linkTelegramAccount({
      code: argument,
      telegramUserId,
      username: message.from?.username,
    });

    if (result.status === "ok") {
      await sendMessage(message.chat.id, linkSuccessMessage(result.account.displayName));
      return;
    }
    if (result.status === "taken") {
      await sendMessage(message.chat.id, LINK_TAKEN_MESSAGE);
      return;
    }
    await sendMessage(message.chat.id, LINK_INVALID_MESSAGE);
    return;
  }

  const account = await findLinkedAccount(telegramUserId);
  await sendMessage(
    message.chat.id,
    account ? startLinkedMessage(account.displayName) : unlinkedMessage(botUsername()),
  );
}
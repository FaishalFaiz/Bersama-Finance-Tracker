import "server-only";

import type { Transaction } from "@/types/database";
import { findLinkedAccount } from "@/lib/telegram/accounts";
import { answerCallbackQuery, editMessageText } from "@/lib/telegram/client";
import {
  CALLBACK_ACTIONS,
  categoryKeyboard,
  parseCallbackData,
  previewKeyboard,
} from "@/lib/telegram/keyboards";
import { deleteManagedEntity, isManageKind } from "@/lib/telegram/manage";
import {
  cancelledMessage,
  categoryPickerMessage,
  draftMessage,
  monthMismatchNote,
  savedMessage,
  type DraftView,
} from "@/lib/telegram/messages";
import {
  categoryName,
  loadCategoriesForUser,
  loadTransaction,
  monthlySummary,
  updateTransaction,
} from "@/lib/telegram/transactions";
import type { TelegramCallbackQuery } from "@/lib/telegram/types";

function draftViewFrom(  transaction: Transaction,
  category: string | null,
  source: DraftView["source"],
): DraftView {
  return {
    type: transaction.type,
    amount: Number(transaction.amount),
    categoryName: category,
    merchant: transaction.merchant,
    description: transaction.description,
    occurredAt: new Date(transaction.occurred_at),
    confidence:
      transaction.ai_confidence === null ? null : Number(transaction.ai_confidence),
    source,
    fromPhoto: transaction.source === "photo",
  };
}

/**
 * "🗑️ Ya, hapus" / "❌ Batal" for data managed through the assistant.
 * Callback data: `del:<wallet|category|budget>:<uuid>` or `del:no:0`.
 */
async function handleDeleteCallback(query: TelegramCallbackQuery): Promise<void> {
  const message = query.message;
  if (!message) {
    await answerCallbackQuery(query.id);
    return;
  }

  const chatId = message.chat.id;
  const messageId = message.message_id;
  const [, kind, id] = (query.data ?? "").split(":");

  if (kind === "no") {
    await answerCallbackQuery(query.id, "Dibatalkan");
    await editMessageText(
      chatId,
      messageId,
      "❌ Dibatalkan. Tidak ada data yang dihapus.",
    );
    return;
  }

  if (!kind || !isManageKind(kind) || !id) {
    await answerCallbackQuery(query.id, "Aksi tidak dikenal.");
    return;
  }

  const account = await findLinkedAccount(query.from.id);
  if (!account) {
    await answerCallbackQuery(query.id, "Akun belum terhubung.", true);
    return;
  }

  try {
    const result = await deleteManagedEntity(account.userId, kind, id);
    await answerCallbackQuery(query.id, result.ok ? "Dihapus" : "Gagal");
    await editMessageText(
      chatId,
      messageId,
      result.ok
        ? `${result.message}\n\n<i>Data di dasbor web sudah ikut diperbarui.</i>`
        : `⚠️ ${result.message}`,
    );
  } catch (error) {
    console.error("[telegram] delete managed entity failed", account.userId, error);
    await answerCallbackQuery(query.id, "Gagal menghapus.", true);
  }
}

export async function handleCallback(query: TelegramCallbackQuery): Promise<void> {
  if (!query.data || !query.message) {
    await answerCallbackQuery(query.id);
    return;
  }

  // Delete confirmations for dompet/kategori/anggaran carry their own format.
  if (query.data.startsWith(`${CALLBACK_ACTIONS.deleteConfirmed}:`)) {
    await handleDeleteCallback(query);
    return;
  }

  const parsed = parseCallbackData(query.data);
  if (!parsed) {
    await answerCallbackQuery(query.id, "Aksi tidak dikenal.");
    return;
  }

  const account = await findLinkedAccount(query.from.id);
  if (!account) {
    await answerCallbackQuery(query.id, "Akun belum terhubung.", true);
    return;
  }

  const transaction = await loadTransaction(parsed.transactionId, account.userId);
  if (!transaction) {
    await answerCallbackQuery(query.id, "Transaksi tidak ditemukan.");
    return;
  }

  const chatId = query.message.chat.id;
  const messageId = query.message.message_id;

  if (parsed.action === CALLBACK_ACTIONS.confirm) {
    if (transaction.status === "confirmed") {
      await answerCallbackQuery(query.id, "Transaksi ini sudah tersimpan.");
      return;
    }
    if (transaction.status === "cancelled") {
      await answerCallbackQuery(query.id, "Transaksi ini sudah dibatalkan.");
      return;
    }

    const updated =
      (await updateTransaction(transaction.id, account.userId, {
        status: "confirmed",
      })) ?? transaction;
    const summary = await monthlySummary(account.userId);
    const name = await categoryName(account.userId, updated.category_id);

    await answerCallbackQuery(query.id, "Tersimpan ✓");
    await editMessageText(
      chatId,
      messageId,
      savedMessage({
        type: updated.type,
        amount: Number(updated.amount),
        categoryName: name,
        occurredAt: new Date(updated.occurred_at),
        balance: summary.balance,
        note: monthMismatchNote(new Date(updated.occurred_at)),
      }),
    );
    return;
  }

  if (parsed.action === CALLBACK_ACTIONS.cancel) {
    if (transaction.status === "pending") {
      await updateTransaction(transaction.id, account.userId, { status: "cancelled" });
    }
    await answerCallbackQuery(query.id, "Dibatalkan");
    await editMessageText(chatId, messageId, cancelledMessage());
    return;
  }

  if (transaction.status !== "pending") {
    await answerCallbackQuery(query.id, "Transaksi ini sudah diproses.");
    return;
  }

  const currentCategory = await categoryName(account.userId, transaction.category_id);
  const categories = await loadCategoriesForUser(account.userId);

  if (parsed.action === CALLBACK_ACTIONS.changeCategory) {
    const pool = categories.filter((category) => category.type === transaction.type);
    await answerCallbackQuery(query.id);
    await editMessageText(
      chatId,
      messageId,
      categoryPickerMessage(currentCategory),
      categoryKeyboard(
        transaction.id,
        pool.map((category) => category.name),
      ),
    );
    return;
  }

  if (parsed.action === CALLBACK_ACTIONS.pickCategory) {
    const pool = categories.filter((category) => category.type === transaction.type);
    const chosen = typeof parsed.arg === "number" ? pool[parsed.arg] : undefined;
    if (!chosen) {
      await answerCallbackQuery(query.id, "Kategori tidak tersedia.");
      return;
    }

    const updated = await updateTransaction(transaction.id, account.userId, {
      category_id: chosen.id,
    });
    await answerCallbackQuery(query.id, `Kategori: ${chosen.name}`);
    await editMessageText(
      chatId,
      messageId,
      draftMessage(draftViewFrom(updated ?? transaction, chosen.name, "manual")),
      previewKeyboard(transaction.id),
    );
    return;
  }

  if (parsed.action === CALLBACK_ACTIONS.toggleType) {
    const nextType = transaction.type === "expense" ? "income" : "expense";
    const pool = categories.filter((category) => category.type === nextType);
    const target =
      pool.find((category) => category.name === "Lainnya") ?? pool[0] ?? null;

    const updated = await updateTransaction(transaction.id, account.userId, {
      type: nextType,
      category_id: target?.id ?? null,
    });
    if (!updated) {
      await answerCallbackQuery(query.id, "Gagal mengubah tipe.");
      return;
    }

    await answerCallbackQuery(
      query.id,
      nextType === "income" ? "Diubah ke pemasukan" : "Diubah ke pengeluaran",
    );
    await editMessageText(
      chatId,
      messageId,
      draftMessage(draftViewFrom(updated, target?.name ?? null, "manual")),
      previewKeyboard(transaction.id),
    );
    return;
  }

  if (parsed.action === CALLBACK_ACTIONS.back) {
    await answerCallbackQuery(query.id);
    await editMessageText(
      chatId,
      messageId,
      draftMessage(draftViewFrom(transaction, currentCategory, "rule")),
      previewKeyboard(transaction.id),
    );
  }
}

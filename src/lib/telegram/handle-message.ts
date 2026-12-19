import "server-only";

import { categorizeTransaction, matchCategory } from "@/lib/gemini/categorize";
import { askFinanceAssistant, type ChatResult } from "@/lib/gemini/chat";
import { transcribeVoice } from "@/lib/gemini/transcribe";
import { extractReceipt } from "@/lib/gemini/vision";
import { isFinanceQuestion, isManageIntent } from "@/lib/parsers/intent";
import {
  parseTransactionSegments,
  MAX_BATCH_ITEMS,
  type ParsedSegment,
} from "@/lib/parsers/segments";
import { parseTransactionText } from "@/lib/parsers/transaction";
import {
  findLinkedAccount,
  linkTelegramAccount,
  unlinkTelegramAccount,
} from "@/lib/telegram/accounts";
import { sendMessage } from "@/lib/telegram/client";
import { deleteConfirmKeyboard, previewKeyboard } from "@/lib/telegram/keyboards";
import {
  createCategory,
  createWallet,
  getCategoryList,
  getWalletSnapshot,
  requestDeleteBudget,
  requestDeleteCategory,
  requestDeleteWallet,
  resolveWalletForTransaction,
  setBudget,
  transferBetweenWallets,
  updateCategory,
  updateWallet,
} from "@/lib/telegram/manage";
import {
  aiQuotaMessage,
  aiUnavailableMessage,
  chatReplyMessage,
  draftMessage,
  GENERIC_ERROR_MESSAGE,
  helpMessage,
  LINK_INVALID_MESSAGE,
  LINK_TAKEN_MESSAGE,
  linkSuccessMessage,
  monthMismatchNote,
  multiLimitMessage,
  multiPendingIntroMessage,
  multiSavedMessage,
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
  VOICE_DOWNLOAD_FAILED_MESSAGE,
  VOICE_EMPTY_MESSAGE,
  VOICE_TOO_LARGE_MESSAGE,
  VOICE_TOO_LONG_MESSAGE,
  VOICE_TRANSCRIBE_FAILED_MESSAGE,
  voicePreviewMessage,
  voiceQuotaExhaustedMessage,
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
import { downloadTelegramVoice } from "@/lib/telegram/voice";
import { getDailyAiLimit, getWriteModel } from "@/lib/gemini/client";
import { currentMonthRange, parseMonthArgument } from "@/lib/utils/period";
import { formatRupiah, formatRupiahBalance } from "@/lib/utils/format";
import { extractWalletHint } from "@/lib/wallets/hint";
import type { TelegramMessage } from "@/lib/telegram/types";
import type { TransactionType } from "@/types/database";

function botUsername(): string {
  return process.env.TELEGRAM_BOT_USERNAME ?? "BersamaFinanceBot";
}

/**
 * Receipts at or above this confidence are saved straight away (no tap);
 * anything lower still asks for confirmation so blurry bills can't pollute
 * the ledger.
 */
const RECEIPT_AUTO_CONFIRM_THRESHOLD = 0.6;

interface TextPipelineOptions {
  /** Voice transcription already charged one AI request for this message. */
  quotaAlreadyConsumed?: boolean;
  /** Voice handler already called `checkChatRateLimit` for this chat. */
  rateLimitAlreadyChecked?: boolean;
}

export async function handleMessage(message: TelegramMessage): Promise<void> {
  const from = message.from;
  if (!from || from.is_bot) return;
  if (message.chat.type !== "private") return;

  if (message.photo?.length) {
    await handlePhotoMessage(message, from.id);
    return;
  }

  if (message.voice) {
    await handleVoiceMessage(message, from.id);
    return;
  }

  const text = (message.text ?? "").trim();
  if (!text) return;

  if (text.startsWith("/")) {
    await handleCommand(text, message, from.id);
    return;
  }

  await handleTextMessage(message, from.id, text);
}

/** Shared pipeline for typed text and voice transcripts. */
async function handleTextMessage(
  message: TelegramMessage,
  telegramUserId: number,
  text: string,
  options: TextPipelineOptions = {},
): Promise<void> {
  const account = await findLinkedAccount(telegramUserId);
  if (!account) {
    await sendMessage(message.chat.id, unlinkedMessage(botUsername()));
    return;
  }

  // Natural-language questions ("laporan bulan ini", "anggaran terbesar")
  // and data-management requests ("buat anggaran makan 5jt") are handled by
  // the AI assistant with real data from Supabase.
  if (isFinanceQuestion(text) || isManageIntent(text)) {
    await handleFinanceQuestion(message, account.userId, text, options);
    return;
  }

  // One message can carry several transactions: "gajian 5jt, dibeliin tas 2,5jt".
  const segments = parseTransactionSegments(text);
  if (segments.length >= 2) {
    if (segments.length > MAX_BATCH_ITEMS) {
      await sendMessage(message.chat.id, multiLimitMessage(MAX_BATCH_ITEMS));
      return;
    }
    await handleBatchMessage(message, account.userId, segments, text, options);
    return;
  }

  const parsed = parseTransactionText(text);
  if (!parsed) {
    await sendMessage(message.chat.id, notUnderstoodMessage());
    return;
  }

  const categories = await loadCategoriesForUser(account.userId);
  const wallet = await resolveWalletForTransaction(
    account.userId,
    extractWalletHint(text),
  );

  // ── Fast path ──────────────────────────────────────────────────────────
  // "makan 34K" / "gaji 5jt": explicit amount, a clear expense/income
  // keyword, and a category the heuristic rules already recognise. No AI
  // call, no confirmation keyboard — save immediately and reply with the
  // receipt. Ambiguous input still goes through the slow path below.
  const explicitAmount = parsed.amountMatch.hasUnit || parsed.amount >= 1_000;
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
      walletId: wallet?.id ?? null,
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
        note: monthMismatchNote(new Date(saved.occurred_at)),
      }),
    );
    return;
  }

  // ── Slow path: AI categorisation + confirmation keyboard ───────────────
  const allowAi = options.quotaAlreadyConsumed
    ? true
    : await tryConsumeAiQuota(account.userId);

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
    walletId: wallet?.id ?? null,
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

async function handleFinanceQuestion(
  message: TelegramMessage,
  userId: string,
  text: string,
  options: TextPipelineOptions = {},
): Promise<void> {
  const chatId = message.chat.id;

  if (!options.rateLimitAlreadyChecked) {
    const rate = checkChatRateLimit(chatId);
    if (!rate.allowed) {
      await sendMessage(chatId, rateLimitedMessage(rate.retryAfterMs));
      return;
    }
  }

  const isManage = isManageIntent(text);

  // Untuk perintah tulis (dompet/kategori/anggaran), coba AI dengan write model
  // terlebih dahulu agar bisa memahami konteks lebih baik, baru fallback ke
  // rule-based jika AI gagal.
  if (isManage) {
    const allowAi = options.quotaAlreadyConsumed ? true : await tryConsumeAiQuota(userId);
    if (allowAi) {
      let result: ChatResult;
      try {
        result = await askFinanceAssistant({
          userId,
          text,
          model: getWriteModel(),
        });
      } catch (error) {
        console.error(
          "[telegram] handleFinanceQuestion (write AI) failed",
          userId,
          text,
          error,
        );
        result = { ok: false, reason: "unavailable" };
      }

      if (result.ok) {
        const reply = chatReplyMessage(result.text, result.page);
        if (result.confirm) {
          await sendMessage(chatId, reply, deleteConfirmKeyboard(result.confirm));
          return;
        }
        await sendMessage(chatId, reply);
        return;
      }
    }

    // Fallback rule-based jika AI tidak tersedia atau gagal.
    const ruleHandled = await handleRuleBasedFinance(chatId, userId, text);
    if (ruleHandled) {
      return;
    }
    await sendMessage(chatId, aiUnavailableMessage());
    return;
  }

  // Pertanyaan baca (laporan, saldo, insight, dll.) → AI dengan model default.
  const allowAi = options.quotaAlreadyConsumed ? true : await tryConsumeAiQuota(userId);
  if (!allowAi) {
    await sendMessage(chatId, aiQuotaMessage(getDailyAiLimit()));
    return;
  }

  let result: ChatResult;
  try {
    result = await askFinanceAssistant({ userId, text });
  } catch (error) {
    console.error("[telegram] handleFinanceQuestion failed", userId, text, error);
    await sendMessage(chatId, aiUnavailableMessage());
    return;
  }

  if (!result.ok) {
    await sendMessage(chatId, aiUnavailableMessage());
    return;
  }

  const reply = chatReplyMessage(result.text, result.page);
  if (result.confirm) {
    await sendMessage(chatId, reply, deleteConfirmKeyboard(result.confirm));
    return;
  }

  await sendMessage(chatId, reply);
}

/**
 * Aturan sederhana (tanpa AI) untuk kelola dompet/kategori/anggaran serta
 * menampilkan daftarnya. Mengembalikan `true` jika pesan berhasil ditangani,
 * sehingga caller dapat melanjutkan ke AI untuk pertanyaan lain.
 *
 * Pola yang didukung:
 *   daftar dompet / dompet saya apa saja
 *   buat dompet <nama> [saldo]
 *   masukkan / tambah / isi <nominal> ke dompet <nama>
 *   buat anggaran <kategori> <nominal>
 *   daftar anggaran / anggaran saya apa saja
 *   hapus dompet / kategori / anggaran <nama>
 */
async function handleRuleBasedFinance(
  chatId: number,
  userId: string,
  text: string,
): Promise<boolean> {
  // Transkrip voice note biasanya diakhiri tanda baca; abaikan agar pola
  // perintah tetap cocok (pertanyaan sudah ditangani sebelum fallback ini).
  const value = text
    .toLowerCase()
    .trim()
    .replace(/[.!?,;:]+$/g, "")
    .trim();

  // ── Daftar dompet ─────────────────────────────────────────────────────
  if (/\b(daftar dompet|dompet saya apa saja|dompet apa saja)\b/.test(value)) {
    const snapshot = await getWalletSnapshot(userId);
    if (snapshot.wallets.length === 0) {
      await sendMessage(
        chatId,
        "📭 Kamu belum punya dompet. Buat dulu, misalnya: buat dompet Nikah 2jt.",
      );
      return true;
    }
    const lines = snapshot.wallets.map(
      (wallet) => `• ${wallet.name}: ${formatRupiah(wallet.balance)}`,
    );
    const summary = [
      `💰 Saldo utama: ${formatRupiahBalance(snapshot.saldo)}`,
      `📦 Terbagi ke dompet: ${formatRupiah(snapshot.allocated)}`,
      `🕳️ Belum dialokasikan: ${formatRupiahBalance(snapshot.unallocated)}`,
    ];
    if (snapshot.unallocated < 0) {
      summary.push(
        "",
        "⚠️ Total dompet melebihi saldo utama. Kurangi saldo salah satu dompet.",
      );
    }
    await sendMessage(chatId, [...summary, "", "Dompet kamu:", ...lines].join("\n"));
    return true;
  }

  // ── Buat dompet: "buat dompet gopay 2jt" / "buat dompet gopay" ─────────
  const createWalletMatch = value.match(
    /^buat dompet\s+(.+?)(?:\s+(\d[\d.,\s]*\s*(?:jt|juta|ribu|rb|k|m)?)?)?$/,
  );
  if (createWalletMatch) {
    const name = cleanNameForWallet(createWalletMatch[1]);
    const amountRaw = createWalletMatch[2];
    let balance: number | undefined;
    if (amountRaw) {
      const { findAmount } = await import("@/lib/parsers/amount");
      const match = findAmount(amountRaw);
      balance = match ? match.amount : undefined;
    }
    const result = await createWallet(userId, { name, balance });
    await sendMessage(chatId, result.message);
    return true;
  }

  // ── Masukkan/tambah saldo ke dompet: "masukkan 2juta ke dompet Nikah" ──
  const addWalletMatch = value.match(
    /^(masukkan|tambah|isi)\s+(.+?)\s+ke\s+dompet\s+(.+)$/,
  );
  if (addWalletMatch) {
    const amountRaw = addWalletMatch[2];
    const name = cleanNameForWallet(addWalletMatch[3]);
    const { findAmount } = await import("@/lib/parsers/amount");
    const match = findAmount(amountRaw);
    if (!match) {
      await sendMessage(
        chatId,
        "⚠️ Nominal tidak valid. Contoh: masukkan 2juta ke dompet Nikah.",
      );
      return true;
    }
    const result = await updateWallet(userId, { name, addBalance: match.amount });
    await sendMessage(chatId, result.message);
    return true;
  }

  // ── Pindahkan saldo antar dompet: "pindahkan 500rb dari dompet A ke dompet B" ──
  const transferMatch = value.match(
    /^(?:pindahkan|pindah|transfer|alihkan)\s+(.+?)\s+dari\s+dompet\s+(.+?)\s+ke\s+dompet\s+(.+)$/,
  );
  if (transferMatch) {
    const { findAmount } = await import("@/lib/parsers/amount");
    const amount = findAmount(transferMatch[1]);
    if (!amount) {
      await sendMessage(
        chatId,
        "⚠️ Nominal tidak valid. Contoh: pindahkan 500rb dari dompet Harian ke dompet Nikah.",
      );
      return true;
    }
    const result = await transferBetweenWallets(userId, {
      from: cleanNameForWallet(transferMatch[2]),
      to: cleanNameForWallet(transferMatch[3]),
      amount: amount.amount,
    });
    await sendMessage(chatId, result.message);
    return true;
  }

  // ── Buat anggaran: "buat anggaran makan 5jt" / "buat anggaran untuk makan 5jt" ──
  const createBudgetMatch = value.match(
    /^buat anggaran\s+(?:untuk\s+)?(.+?)\s+(\d[\d.,\s]*\s*(?:jt|juta|ribu|rb|k|m)?)$/,
  );
  if (createBudgetMatch) {
    const category = cleanNameForWallet(createBudgetMatch[1]);
    const { findAmount } = await import("@/lib/parsers/amount");
    const match = findAmount(createBudgetMatch[2]);
    if (!match) {
      await sendMessage(
        chatId,
        "⚠️ Nominal tidak valid. Contoh: buat anggaran makan 5jt.",
      );
      return true;
    }
    const result = await setBudget(userId, { category, amount: match.amount });
    await sendMessage(chatId, result.message);
    return true;
  }

  // ── Daftar anggaran (kategori pengeluaran) ────────────────────────────
  if (/\b(daftar anggaran|anggaran saya apa saja|anggaran apa saja)\b/.test(value)) {
    const categories = await getCategoryList(userId, "expense");
    if (categories.length === 0) {
      await sendMessage(chatId, "📭 Kamu belum punya kategori pengeluaran.");
      return true;
    }
    const lines = categories.map((c) => `• ${c.name}`);
    await sendMessage(chatId, ["🎯 Kategori pengeluaran:", "", ...lines].join("\n"));
    return true;
  }

  return false;
}

/** Bersihkan nama dompet/kategori dari kata pengisi dan tanda petik. */
function cleanNameForWallet(name: string): string {
  return name
    .replace(/^["']|["']$/g, "")
    .replace(/\b(untuk|nama|nya|adalah|dengan)\b/gi, " ")
    .replace(/\s+/g, " ")
    .replace(/[.!?,;:]+(?=\s*$)/, "")
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/**
 * Several transactions in one message. Each line item is parsed on its own;
 * items whose category is obvious are saved immediately, the rest arrive as
 * drafts with the usual Simpan/Batal buttons.
 */
async function handleBatchMessage(
  message: TelegramMessage,
  userId: string,
  segments: ParsedSegment[],
  rawText: string,
  options: TextPipelineOptions = {},
): Promise<void> {
  const chatId = message.chat.id;
  const categories = await loadCategoriesForUser(userId);

  interface Prepared {
    index: number;
    text: string;
    type: TransactionType;
    typeConfidence: number;
    amount: number;
    occurredAt: Date;
    merchant: string | null;
    description: string;
    categoryId: string | null;
    categoryName: string | null;
    walletId: string | null;
    confidence: number | null;
    source: "rule" | "ai" | "fallback";
    degraded?: "quota" | "error" | "invalid";
    autoConfirm: boolean;
  }

  const prepared: Prepared[] = segments.map((segment, index) => {
    const hint = segment.parsed.categoryHint;
    const matched = hint ? matchCategory(categories, hint, segment.parsed.type) : null;
    const clear = matched && matched.name !== "Lainnya" ? matched : null;

    return {
      index,
      text: segment.text,
      type: segment.parsed.type,
      typeConfidence: segment.parsed.typeConfidence,
      amount: segment.parsed.amount,
      occurredAt: segment.parsed.occurredAt,
      merchant: segment.parsed.merchant,
      description: segment.text,
      categoryId: clear?.id ?? null,
      categoryName: clear?.name ?? null,
      walletId: null,
      confidence: null,
      source: "rule",
      autoConfirm: Boolean(clear),
    };
  });

  // Everything not covered by the keyword rules gets one AI pass; when the
  // daily quota is gone it simply stays a draft.
  const unsure = prepared.filter((item) => !item.autoConfirm);
  if (unsure.length > 0) {
    const allowAi = options.quotaAlreadyConsumed ? true : await tryConsumeAiQuota(userId);
    const outcomes = await Promise.all(
      unsure.map((item) =>
        categorizeTransaction({
          text: item.text,
          type: item.type,
          typeConfidence: item.typeConfidence,
          merchant: item.merchant,
          categories,
          allowAi,
        }),
      ),
    );

    unsure.forEach((item, position) => {
      const outcome = outcomes[position];
      item.type = outcome.type;
      item.merchant = outcome.merchant;
      item.categoryId = outcome.categoryId;
      item.categoryName = outcome.categoryName;
      item.confidence = outcome.confidence;
      item.source =
        outcome.source === "ai" ? "ai" : outcome.source === "rule" ? "rule" : "fallback";
      item.degraded = outcome.degraded;
      item.autoConfirm = false;
    });
  }

  // Dompet disebut di item mana pun ("dari dompet Harian") dipetakan ke dompet
  // yang benar-benar ada; kalau tidak yakin, biarkan transaksi tanpa dompet.
  for (const item of prepared) {
    const wallet = await resolveWalletForTransaction(
      userId,
      extractWalletHint(item.text),
    );
    item.walletId = wallet?.id ?? null;
  }

  try {
    const confirmed = prepared.filter((item) => item.autoConfirm);
    for (const item of confirmed) {
      await createConfirmedTransaction({
        userId,
        type: item.type,
        amount: item.amount,
        categoryId: item.categoryId,
        walletId: item.walletId,
        merchant: item.merchant,
        description: item.description,
        occurredAt: item.occurredAt,
        rawInput: rawText,
        chatId,
        messageId: message.message_id,
        aiConfidence: null,
        sourceSuffix: String(item.index + 1),
      });
    }

    if (confirmed.length > 0) {
      const summary = await monthlySummary(userId);
      await sendMessage(
        chatId,
        multiSavedMessage({
          items: confirmed.map((item) => ({
            type: item.type,
            amount: item.amount,
            categoryName: item.categoryName,
          })),
          balance: summary.balance,
        }),
      );
    }

    const pending = prepared.filter((item) => !item.autoConfirm);
    if (pending.length > 0) {
      await sendMessage(chatId, multiPendingIntroMessage(pending.length));
    }

    for (const item of pending) {
      const transaction = await createPendingTransaction({
        userId,
        type: item.type,
        amount: item.amount,
        categoryId: item.categoryId,
        walletId: item.walletId,
        merchant: item.merchant,
        description: item.description,
        occurredAt: item.occurredAt,
        rawInput: rawText,
        chatId,
        messageId: message.message_id,
        aiConfidence: item.source === "ai" ? item.confidence : null,
        sourceSuffix: String(item.index + 1),
      });

      await sendMessage(
        chatId,
        draftMessage({
          type: transaction.type,
          amount: Number(transaction.amount),
          categoryName: item.categoryName,
          merchant: item.merchant,
          description: item.description,
          occurredAt: new Date(transaction.occurred_at),
          confidence: item.confidence,
          source: item.source,
          degraded: item.degraded,
        }),
        previewKeyboard(transaction.id),
      );
    }
  } catch (error) {
    console.error("[telegram] batch transactions failed", userId, error);
    await sendMessage(chatId, GENERIC_ERROR_MESSAGE);
  }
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
  const wallet = await resolveWalletForTransaction(
    account.userId,
    extractWalletHint(message.caption ?? ""),
  );
  const receipt = await extractReceipt({
    base64: download.base64,
    mimeType: download.mimeType,
    caption: message.caption?.trim() || undefined,
    categories,
  });

  if (!receipt.ok) {
    console.error("[telegram] receipt unreadable", account.userId, receipt.reason);
    await sendMessage(chatId, PHOTO_FAILED_MESSAGE);
    return;
  }

  // Opsi A: total yang terbaca yakin langsung disimpan tanpa perlu tap.
  if (receipt.confidence >= RECEIPT_AUTO_CONFIRM_THRESHOLD) {
    try {
      const transaction = await createConfirmedTransaction({
        userId: account.userId,
        type: receipt.type,
        amount: receipt.amount,
        categoryId: receipt.categoryId,
        walletId: wallet?.id ?? null,
        merchant: receipt.merchant,
        description: message.caption?.trim().slice(0, 120) || "Foto struk",
        occurredAt: receipt.occurredAt,
        rawInput: message.caption?.trim() || "[foto struk]",
        chatId,
        messageId: message.message_id,
        aiConfidence: receipt.confidence,
        source: "photo",
      });

      const summary = await monthlySummary(account.userId);
      await sendMessage(
        chatId,
        savedMessage({
          type: transaction.type,
          amount: Number(transaction.amount),
          categoryName: receipt.categoryName,
          occurredAt: new Date(transaction.occurred_at),
          balance: summary.balance,
          note: monthMismatchNote(new Date(transaction.occurred_at)),
        }),
      );
      return;
    } catch (error) {
      console.error("[telegram] photo auto-confirm failed", account.userId, error);
      await sendMessage(chatId, GENERIC_ERROR_MESSAGE);
      return;
    }
  }

  // Di bawah ambang → pending + preview keyboard (lalu konfirmasi).
  try {
    const transaction = await createPendingTransaction({
      userId: account.userId,
      type: receipt.type,
      amount: receipt.amount,
      categoryId: receipt.categoryId,
      walletId: wallet?.id ?? null,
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
  } catch (error) {
    console.error("[telegram] photo draft failed", account.userId, error);
    await sendMessage(chatId, GENERIC_ERROR_MESSAGE);
  }
}

async function handleVoiceMessage(
  message: TelegramMessage,
  telegramUserId: number,
): Promise<void> {
  const chatId = message.chat.id;
  const voice = message.voice;
  if (!voice) return;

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

  // Voice notes live in memory only: download → transcribe → discard. No storage row.
  const download = await downloadTelegramVoice(voice);
  if (download.status === "too_long") {
    await sendMessage(chatId, VOICE_TOO_LONG_MESSAGE);
    return;
  }
  if (download.status === "too_large") {
    await sendMessage(chatId, VOICE_TOO_LARGE_MESSAGE);
    return;
  }
  if (download.status === "failed") {
    await sendMessage(chatId, VOICE_DOWNLOAD_FAILED_MESSAGE);
    return;
  }

  // One voice note costs one AI request: transcription and any downstream AI
  // step share that same quota charge.
  const allowAi = await tryConsumeAiQuota(account.userId);
  if (!allowAi) {
    await sendMessage(chatId, voiceQuotaExhaustedMessage(getDailyAiLimit()));
    return;
  }

  const result = await transcribeVoice({
    base64: download.base64,
    mimeType: download.mimeType,
  });

  if (!result.ok) {
    console.error("[telegram] voice transcription failed", account.userId, result.reason);
    await sendMessage(
      chatId,
      result.reason === "empty" ? VOICE_EMPTY_MESSAGE : VOICE_TRANSCRIBE_FAILED_MESSAGE,
    );
    return;
  }

  // Show what was heard before feeding it into the same pipeline as typed text.
  await sendMessage(chatId, voicePreviewMessage(result.transcript));
  await handleTextMessage(message, telegramUserId, result.transcript, {
    quotaAlreadyConsumed: true,
    rateLimitAlreadyChecked: true,
  });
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

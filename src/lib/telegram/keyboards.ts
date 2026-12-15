import type { InlineKeyboard } from "@/lib/telegram/client";
import type { ManageKind } from "@/lib/telegram/manage";

export const CALLBACK_ACTIONS = {
  confirm: "ok",
  cancel: "no",
  changeCategory: "cc",
  pickCategory: "pc",
  toggleType: "tt",
  back: "vv",
  deleteConfirmed: "del",
} as const;

export interface ParsedCallback {
  action: string;
  transactionId: string;
  arg?: number;
}

export function previewKeyboard(transactionId: string): InlineKeyboard {
  return [
    [
      { text: "✅ Simpan", callback_data: `ok:${transactionId}` },
      { text: "🏷️ Kategori", callback_data: `cc:${transactionId}` },
      { text: "🔄 Tipe", callback_data: `tt:${transactionId}` },
    ],
    [{ text: "❌ Batal", callback_data: `no:${transactionId}` }],
  ];
}

export function categoryKeyboard(
  transactionId: string,
  categoryNames: string[],
): InlineKeyboard {
  const rows: InlineKeyboard = [];
  for (let index = 0; index < categoryNames.length; index += 2) {
    rows.push(
      categoryNames.slice(index, index + 2).map((name, offset) => ({
        text: name,
        callback_data: `pc:${transactionId}:${index + offset}`,
      })),
    );
  }
  rows.push([{ text: "« Kembali", callback_data: `vv:${transactionId}` }]);
  return rows;
}

export function backKeyboard(transactionId: string): InlineKeyboard {
  return [[{ text: "« Kembali", callback_data: `vv:${transactionId}` }]];
}

/** Confirmation for deleting a dompet/kategori/anggaran from the assistant. */
export function deleteConfirmKeyboard(pending: {
  kind: ManageKind;
  id: string;
}): InlineKeyboard {
  return [
    [
      { text: "🗑️ Ya, hapus", callback_data: `del:${pending.kind}:${pending.id}` },
      { text: "❌ Batal", callback_data: "del:no:0" },
    ],
  ];
}

export function parseCallbackData(data: string): ParsedCallback | null {
  const [action, transactionId, rawArg] = data.split(":");
  if (!action || !transactionId) return null;

  let arg: number | undefined;
  if (rawArg !== undefined) {
    arg = Number(rawArg);
    if (!Number.isInteger(arg) || arg < 0) return null;
  }

  return { action, transactionId, arg };
}

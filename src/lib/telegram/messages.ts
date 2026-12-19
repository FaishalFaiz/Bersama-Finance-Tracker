import {
  formatDayLabel,
  formatRupiah,
  formatRupiahBalance,
  formatTime,
} from "@/lib/utils/format";
import { wibMonthLabel, wibParts } from "@/lib/utils/datetime";
import type { MonthlyReport } from "@/lib/telegram/reports";
import type { TransactionType } from "@/types/database";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Public web app base URL (no trailing slash), or "" when not configured. */
function appBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");
}

export type WebPageKey = "dashboard" | "laporan" | "riwayat" | "dompet" | "anggaran";

const WEB_PAGE: Record<WebPageKey, { path: string; label: string }> = {
  dashboard: { path: "/dashboard", label: "Buka dasbor" },
  laporan: { path: "/laporan", label: "Lihat laporan lengkap" },
  riwayat: { path: "/riwayat", label: "Lihat riwayat transaksi" },
  dompet: { path: "/dompet", label: "Buka dompet & kategori" },
  anggaran: { path: "/anggaran", label: "Buka anggaran" },
};

/** HTML anchor to a dashboard page, or "" when the app URL is unset. */
export function webPageLink(page: WebPageKey): string {
  const base = appBaseUrl();
  if (!base) return "";
  const meta = WEB_PAGE[page];
  return `🔗 <a href="${base}${meta.path}">${meta.label}</a>`;
}

const TYPE_LABEL: Record<TransactionType, string> = {
  expense: "Pengeluaran",
  income: "Pemasukan",
};

const TYPE_ICON: Record<TransactionType, string> = {
  expense: "💸",
  income: "💰",
};

export interface DraftView {
  type: TransactionType;
  amount: number;
  categoryName: string | null;
  merchant: string | null;
  description: string | null;
  occurredAt: Date;
  confidence: number | null;
  source: "ai" | "rule" | "fallback" | "manual";
  degraded?: "quota" | "error" | "invalid";
  /** Draft came from a receipt photo rather than typed text. */
  fromPhoto?: boolean;
  /** Receipt date was unreadable, so "today" was used. */
  dateGuessed?: boolean;
}

function sourceNote(draft: DraftView): string {
  if (draft.source === "ai") {
    const percent =
      draft.confidence === null ? "" : ` (${Math.round(draft.confidence * 100)}%)`;
    return draft.fromPhoto
      ? `Dibaca dari foto struk oleh AI${percent}.`
      : `Dikategorikan otomatis oleh AI${percent}.`;
  }
  if (draft.source === "manual") {
    return "Kategori dipilih manual. Tersimpan saat kamu menekan Simpan.";
  }
  if (draft.degraded === "quota") {
    return "Kuota AI harian habis — kategori dipilih otomatis.";
  }
  if (draft.degraded) {
    return "AI sedang tidak tersedia — kategori dipilih otomatis.";
  }
  return "Kategori dipilih dari aturan otomatis.";
}

export function draftMessage(draft: DraftView): string {
  const note = (draft.merchant ?? draft.description ?? "").trim();
  const lines = [
    draft.fromPhoto ? "📷 <b>Struk terbaca</b>" : "🧾 <b>Konfirmasi transaksi</b>",
    "",
    `${TYPE_ICON[draft.type]} Nominal: <b>${formatRupiah(draft.amount)}</b>`,
    `📌 Tipe: ${TYPE_LABEL[draft.type]}`,
    `🏷️ Kategori: ${escapeHtml(draft.categoryName ?? "Belum dipilih")}`,
    note ? `📝 Catatan: ${escapeHtml(note.slice(0, 120))}` : null,
    `🗓️ Waktu: ${formatDayLabel(draft.occurredAt)}, ${formatTime(draft.occurredAt)} WIB`,
    draft.dateGuessed
      ? "<i>Tanggal di struk tidak terbaca — saya pakai tanggal hari ini.</i>"
      : null,
    "",
    `<i>${sourceNote(draft)}</i>`,
    "",
    "Simpan transaksi ini?",
  ];

  return lines.filter((line): line is string => line !== null).join("\n");
}

export function savedMessage(input: {
  type: TransactionType;
  amount: number;
  categoryName: string | null;
  occurredAt: Date;
  balance: number;
  /** Extra italic line, e.g. a receipt dated in another month. */
  note?: string | null;
}): string {
  return [
    "✅ <b>Transaksi tersimpan</b>",
    "",
    `${TYPE_ICON[input.type]} <b>${formatRupiah(input.amount)}</b> · ${TYPE_LABEL[input.type]}`,
    `🏷️ ${escapeHtml(input.categoryName ?? "Tanpa kategori")}`,
    `🗓️ ${formatDayLabel(input.occurredAt)}, ${formatTime(input.occurredAt)} WIB`,
    "",
    `Saldo bulan ini: <b>${formatRupiahBalance(input.balance)}</b>`,
    input.note ? `\n<i>${escapeHtml(input.note)}</i>` : null,
    "",
    "<i>Ketik /undo untuk membatalkan transaksi terakhir.</i>",
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}

/**
 * Confirmation summary when one chat message contains several transactions
 * and all of them were clear enough to save right away.
 */
export function multiSavedMessage(input: {
  items: Array<{
    type: TransactionType;
    amount: number;
    categoryName: string | null;
  }>;
  balance: number;
}): string {
  const lines = [
    `✅ <b>${input.items.length} transaksi tersimpan</b>`,
    "",
    ...input.items.map(
      (item) =>
        `${TYPE_ICON[item.type]} ${formatRupiah(item.amount)} · ${TYPE_LABEL[item.type]} · ${escapeHtml(item.categoryName ?? "Tanpa kategori")}`,
    ),
    "",
    `Saldo bulan ini: <b>${formatRupiahBalance(input.balance)}</b>`,
    "",
    "<i>Ketik /undo untuk membatalkan transaksi terakhir.</i>",
  ];

  return lines.join("\n");
}

/** Shown right before the per-item drafts that still need a tap. */
export function multiPendingIntroMessage(count: number): string {
  return [
    `🧾 <b>${count} transaksi perlu konfirmasi</b>`,
    "",
    "Saya kirim satu per satu di bawah — tekan Simpan atau Batal pada tiap draft.",
  ].join("\n");
}

/** Too many line items in a single message. */
export function multiLimitMessage(limit: number): string {
  return [
    `📋 Maksimal <b>${limit} transaksi</b> per pesan.`,
    "",
    "Coba bagi jadi beberapa pesan, atau kirim satu per satu.",
  ].join("\n");
}

/**
 * Explains why the monthly balance did not move: the transaction was dated in
 * another month (common for receipts photographed later).
 */ export function monthMismatchNote(occurredAt: Date): string | null {
  const now = wibParts();
  const then = wibParts(occurredAt);
  if (now.year === then.year && now.month === then.month) return null;

  return `Transaksi ini masuk ke laporan ${wibMonthLabel(occurredAt)}, bukan bulan ini — jadi saldo bulan ini tidak berubah.`;
}

export function cancelledMessage(): string {
  return "❌ Transaksi dibatalkan. Tidak ada yang dicatat.";
}

export function categoryPickerMessage(current: string | null): string {
  return [
    "🏷️ <b>Pilih kategori</b>",
    "",
    current
      ? `Sekarang: ${escapeHtml(current)}. Pilih yang lebih tepat:`
      : "Pilih salah satu kategori di bawah:",
  ].join("\n");
}

export function unlinkedMessage(botUsername: string): string {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");
  const webHint = appUrl ? ` di ${appUrl}/web` : " di dasbor web Bersama";

  return [
    "👋 Halo! Akun Telegram ini belum terhubung ke Bersama.",
    "",
    "Cara menghubungkan:",
    `1. Masuk ke dasbor web${webHint}.`,
    "2. Buka <b>Pengaturan → Hubungkan Telegram</b>, lalu klik <b>Buat Kode Tautan</b>.",
    "3. Salin kode 8 karakter, lalu kirim: <code>/start KODE</code>",
    "",
    "Kode dibuat dari web (bukan dari bot) supaya akun Anda aman.",
    `Bot: @${escapeHtml(botUsername)}`,
  ].join("\n");
}

export function startLinkedMessage(name: string): string {
  return [
    `Halo, <b>${escapeHtml(name)}</b>! 👋`,
    "",
    "Kirim pesan seperti:",
    "• <code>kopi 25rb</code>",
    "• <code>makan siang 35 ribu kemarin</code>",
    "• <code>gaji 8jt</code>",
    "",
    "Transaksi yang jelas langsung saya simpan. Yang ambigu akan saya minta konfirmasi dulu.",
    "",
    "Bisa juga beberapa transaksi sekaligus: <code>gajian 5jt, dibeliin tas 2,5jt</code>.",
    "Atau atur dompet/anggaran: <code>buat anggaran makan 5jt</code>.",
    "",
    "Kirim <b>foto struk</b> dan saya bacakan totalnya — kalau yakin, langsung tersimpan.",
    "Atau kirim <b>voice note</b> (maks. 60 detik) — saya transkripsikan dulu, lalu catat seperti pesan teks.",
    "",
    "Perintah: /ringkasan · /laporan · /undo · /help",
  ].join("\n");
}

export function helpMessage(botUsername: string): string {
  return [
    "📖 <b>Cara pakai Bersama</b>",
    "",
    "<b>Catat pengeluaran</b>",
    "<code>kopi 25rb</code>",
    "<code>belanja bulanan 350rb indomaret</code>",
    "",
    "<b>Catat pemasukan</b>",
    "<code>gaji 8jt</code>",
    "<code>bonus 1,5jt</code>",
    "",
    "<b>Dengan waktu</b>",
    "<code>makan malam 60rb kemarin</code>",
    "<code>parkir 5rb tanggal 3</code>",
    "",
    "<b>Beberapa transaksi sekaligus</b>",
    "<code>gajian 5jt, dibeliin tas 2,5jt</code>",
    "<code>makan 25rb dan parkir 5rb</code>",
    "",
    "<i>Transaksi yang jelas langsung disimpan; yang ambigu akan dikonfirmasi.</i>",
    "",
    "<b>Voice note</b>",
    "Rekam maksimal 60 detik — saya transkripsikan dulu, tampilkan yang saya dengar, lalu proses seperti pesan teks.",
    "<i>Audio hanya diproses di memori dan tidak disimpan.</i>",
    "",
    "<b>Foto struk</b>",
    "Kirim foto bon belanja → saya baca total + kategorinya.",
    "<i>Foto hanya diproses di memori dan tidak disimpan.</i>",
    "",
    "<b>Kelola dompet, kategori, anggaran</b>",
    "Cukup minta lewat chat, saya yang ubah datanya:",
    '• "buat dompet Nikah 2jt"',
    '• "masukkan 500rb ke dompet Nikah"',
    '• "buat anggaran makan 5jt"',
    '• "ubah anggaran transportasi jadi 800rb"',
    '• "hapus kategori Liburan"',
    "",
    "<b>Pertanyaan AI</b>",
    "Tanyakan secara natural bahasa Indonesia, misalnya:",
    '• "laporan bulan ini"',
    '• "anggaran saya yang terbesar"',
    '• "saldo saya berapa"',
    '• "kategori pengeluaran terbesar"',
    '• "dompet apa saja"',
    "",
    "<b>Perintah</b>",
    "/ringkasan — ringkasan bulan ini",
    "/laporan [bulan] — laporan bulanan (mis. /laporan 2026-11)",
    "/undo — batalkan transaksi terakhir",
    "/putus — putuskan akun Telegram ini",
    "/help — bantuan ini",
    "",
    `Bot: @${escapeHtml(botUsername)}`,
  ].join("\n");
}

export function notUnderstoodMessage(): string {
  return [
    "🤔 Saya belum menemukan nominal di pesan itu.",
    "",
    "Coba tulis seperti:",
    "• <code>kopi 25rb</code>",
    "• <code>gaji 8jt</code>",
    "",
    "Ketik /help untuk contoh lain.",
  ].join("\n");
}

export function linkSuccessMessage(name: string): string {
  return [
    `✅ Akun berhasil terhubung, <b>${escapeHtml(name)}</b>!`,
    "",
    "Sekarang kirim transaksi pertamamu, misalnya <code>kopi 25rb</code>.",
  ].join("\n");
}

export const LINK_INVALID_MESSAGE =
  "⚠️ Kode tautan tidak valid atau sudah kedaluwarsa. Buat kode baru dari dasbor web.";

export const LINK_TAKEN_MESSAGE = [
  "⚠️ Akun Telegram ini masih terhubung ke akun Bersama lain.",
  "",
  "Untuk pindah akun:",
  "1. Kirim /putus untuk memutus koneksi akun lama.",
  "2. Masuk ke akun tujuan di web, buat kode tautan baru.",
  "3. Kirim /start KODE di sini.",
].join("\n");

export function undoSuccessMessage(input: {
  type: TransactionType;
  amount: number;
  categoryName: string | null;
}): string {
  return [
    "↩️ <b>Transaksi terakhir dibatalkan</b>",
    "",
    `${TYPE_ICON[input.type]} ${formatRupiah(input.amount)} · ${TYPE_LABEL[input.type]}`,
    `🏷️ ${escapeHtml(input.categoryName ?? "Tanpa kategori")}`,
    "",
    "Data sudah dihapus dari dasbor.",
  ].join("\n");
}

export const UNDO_EMPTY_MESSAGE =
  "Tidak ada transaksi yang bisa dibatalkan. /undo hanya membatalkan transaksi terakhir dari Telegram.";

export function unlinkSuccessMessage(previousName: string): string {
  return [
    `🔓 Akun Telegram ini sudah diputus dari <b>${escapeHtml(previousName)}</b>.`,
    "",
    "Pesan berikutnya tidak lagi dicatat ke akun itu.",
    "",
    "Untuk pindah akun:",
    "1. Masuk ke akun tujuan di web.",
    "2. Buka <b>Pengaturan → Hubungkan Telegram</b>, buat kode tautan.",
    "3. Kirim <code>/start KODE</code> di sini.",
  ].join("\n");
}

export const UNLINK_EMPTY_MESSAGE =
  "Akun Telegram ini memang belum terhubung ke akun Bersama mana pun.\n\nKalau ingin menghubungkan, buat kode tautan dari dasbor web lalu kirim <code>/start KODE</code>.";

export const REPORT_USAGE_MESSAGE = [
  "Format laporan yang bisa dipakai:",
  "• <code>/laporan</code> — bulan ini",
  "• <code>/laporan bulan_lalu</code> — bulan sebelumnya",
  "• <code>/laporan 2026-11</code> — bulan tertentu",
].join("\n");

export const GENERIC_ERROR_MESSAGE =
  "⚠️ Maaf, saya gagal memproses permintaan itu. Coba lagi sebentar lagi.";

export function quotaExhaustedMessage(limit: number): string {
  return [
    `📷 Kuota AI harian kamu habis (${limit} permintaan/hari).`,
    "",
    "Kuota pulih lagi besok pukul 00.00 WIB.",
    "",
    "Sementara itu, transaksi teks yang jelas tetap bisa dicatat langsung — misalnya <code>makan 34rb</code>.",
  ].join("\n");
}

export function rateLimitedMessage(retryAfterMs: number): string {
  const seconds = Math.max(1, Math.ceil(retryAfterMs / 1000));
  return `⏳ Terlalu cepat. Tunggu ${seconds} detik lalu coba lagi.`;
}

/** Shows what the bot heard before the transcript enters the text pipeline. */
export function voicePreviewMessage(transcript: string): string {
  return `🎙️ <b>Didengar:</b> "${escapeHtml(transcript)}"`;
}

export const VOICE_TOO_LONG_MESSAGE = [
  "🎙️ Voice note-nya terlalu panjang (maksimal 60 detik).",
  "",
  "Coba rekam ulang lebih singkat, atau ketik transaksinya: <code>makan 35rb</code>.",
].join("\n");

export const VOICE_TOO_LARGE_MESSAGE = [
  "🎙️ Voice note-nya terlalu besar untuk saya proses (maksimal 5 MB).",
  "",
  "Coba rekam ulang lebih singkat, atau ketik transaksinya: <code>makan 35rb</code>.",
].join("\n");

export const VOICE_DOWNLOAD_FAILED_MESSAGE = [
  "🤔 Saya gagal mengambil file voice note ini dari Telegram.",
  "",
  "Coba kirim ulang voice note-nya, atau ketik transaksinya: <code>makan 35rb</code>.",
].join("\n");

export const VOICE_TRANSCRIBE_FAILED_MESSAGE = [
  "🎙️ Maaf, voice note ini belum bisa saya transkripsikan.",
  "",
  "Coba rekam ulang dengan suara lebih jelas, atau ketik transaksinya: <code>makan 35rb</code>.",
].join("\n");

export const VOICE_EMPTY_MESSAGE = [
  "🎙️ Saya tidak mendengar ucapan yang jelas di voice note itu.",
  "",
  "Coba rekam ulang, atau ketik transaksinya: <code>makan 35rb</code>.",
].join("\n");

export function voiceQuotaExhaustedMessage(limit: number): string {
  return [
    `🎙️ Kuota AI harian kamu habis (${limit} permintaan/hari).`,
    "",
    "Kuota pulih lagi besok pukul 00.00 WIB.",
    "",
    "Sementara itu, kamu masih bisa mengetik transaksi, misalnya <code>makan 34rb</code>.",
  ].join("\n");
}

export const PHOTO_TOO_LARGE_MESSAGE = [
  "📷 Fotonya terlalu besar untuk saya baca (maksimal 5 MB).",
  "",
  "Coba kirim ulang dengan ukuran lebih kecil, atau ketik transaksinya: <code>belanja 120rb</code>.",
].join("\n");

export const PHOTO_FAILED_MESSAGE = [
  "🤔 Saya belum bisa membaca struk ini — fotonya mungkin buram atau totalnya tidak terlihat jelas.",
  "",
  "Coba foto ulang dengan pencahayaan lebih baik, atau ketik manual: <code>belanja 120rb indomaret</code>.",
].join("\n");

export const PHOTO_HINT_MESSAGE =
  "📷 Kirim foto struk/bon belanja sebagai foto (bukan file dokumen). Saya akan membaca total dan kategorinya, lalu minta konfirmasi sebelum menyimpan.";

function reportHeadline(report: MonthlyReport): string[] {
  return [
    `💰 Pemasukan: <b>${formatRupiah(report.income)}</b>`,
    `💸 Pengeluaran: <b>${formatRupiah(report.expense)}</b>`,
    `🧮 Saldo: <b>${formatRupiahBalance(report.balance)}</b>`,
    `🧾 ${report.transactionCount} transaksi tercatat`,
  ];
}

function categoryLines(categories: MonthlyReport["categories"], limit: number): string[] {
  if (categories.length === 0) return ["Belum ada pengeluaran bulan ini."];

  return categories
    .slice(0, limit)
    .map(
      (category, index) =>
        `${index + 1}. ${escapeHtml(category.name)} — ${formatRupiah(category.amount)}`,
    );
}

export function summaryMessage(report: MonthlyReport): string {
  const lines = [
    `📊 <b>Ringkasan ${escapeHtml(report.range.label)}</b>`,
    "",
    ...reportHeadline(report),
    "",
    "🏷️ <b>Pengeluaran terbesar</b>",
    ...categoryLines(report.categories, 3),
  ].join("\n");

  const webLink = webPageLink("dashboard");
  return webLink ? `${lines}\n\n${webLink}` : lines;
}

export function reportMessage(report: MonthlyReport): string {
  const lines = [
    `📈 <b>Laporan ${escapeHtml(report.range.label)}</b>`,
    "",
    ...reportHeadline(report),
    "",
    "🏷️ <b>Pengeluaran per kategori</b>",
    ...categoryLines(report.categories, 10),
  ];

  if (report.budgets.length > 0) {
    lines.push("", "🎯 <b>Anggaran</b>");
    for (const budget of report.budgets) {
      const percent =
        budget.amount > 0 ? Math.round((budget.spent / budget.amount) * 100) : 0;
      const flag = budget.spent > budget.amount ? " ⚠️" : "";
      lines.push(
        `• ${escapeHtml(budget.name)}: ${formatRupiah(budget.spent)} / ${formatRupiah(budget.amount)} (${percent}%)${flag}`,
      );
    }
  } else {
    lines.push("", "🎯 Belum ada anggaran untuk bulan ini.");
  }

  const webLink = webPageLink("laporan");
  return webLink ? `${lines.join("\n")}\n\n${webLink}` : lines.join("\n");
}

/** Chat answer from the AI assistant, with the matching web page link. */
export function chatReplyMessage(text: string, page: WebPageKey | null): string {
  const body = escapeHtml(text.trim());
  const link = page ? webPageLink(page) : "";
  return link ? `${body}\n\n${link}` : body;
}

export function aiQuotaMessage(limit: number): string {
  return [
    `🤖 Kuota AI harian kamu habis (${limit} permintaan/hari).`,
    "",
    "Kuota pulih lagi besok pukul 00.00 WIB.",
    "",
    "Sementara itu kamu masih bisa mencatat transaksi, dan memakai /ringkasan atau /laporan.",
  ].join("\n");
}

export function aiUnavailableMessage(): string {
  const lines = [
    "🤖 Maaf, asisten AI sedang tidak bisa dihubungi.",
    "",
    "Coba lagi sebentar lagi, atau pakai /ringkasan dan /laporan.",
  ];

  const link = webPageLink("laporan");
  if (link) lines.push("", link);
  return lines.join("\n");
}

import { format, formatDistanceToNowStrict, isToday, isYesterday } from "date-fns";
import { id as localeId } from "date-fns/locale";

/** Format integer rupiah, e.g. 142000 -> "Rp 142.000". */
export function formatRupiah(value: number, opts?: { space?: boolean }) {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  const formatted = new Intl.NumberFormat("id-ID").format(Math.abs(safe));
  const space = opts?.space ?? true;
  return `Rp${space ? " " : ""}${formatted}`;
}

/** Format with an explicit +/- sign, e.g. -45000 -> "-Rp 45.000". */
export function formatRupiahSigned(value: number) {
  const sign = value < 0 ? "-" : "+";
  return `${sign}${formatRupiah(value)}`;
}

/** Compact rupiah for tight spaces, e.g. 1250000 -> "Rp 1,25 jt". */
export function formatRupiahCompact(value: number) {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000_000) return `${sign}Rp ${trim(abs / 1_000_000_000)} M`;
  if (abs >= 1_000_000) return `${sign}Rp ${trim(abs / 1_000_000)} jt`;
  if (abs >= 1_000) return `${sign}Rp ${trim(abs / 1_000)} rb`;
  return `${sign}Rp ${abs}`;
}

function trim(n: number) {
  return n
    .toFixed(2)
    .replace(/\.0+$/, "")
    .replace(/(\.\d)0$/, "$1")
    .replace(".", ",");
}

/** "Hari Ini", "Kemarin" or a formatted date. */
export function formatDayLabel(date: Date) {
  if (isToday(date)) return "Hari Ini";
  if (isYesterday(date)) return "Kemarin";
  return format(date, "d MMM yyyy", { locale: localeId });
}

/** e.g. "16:45". */
export function formatTime(date: Date) {
  return format(date, "HH:mm");
}

/** e.g. "12 Des 2026". */
export function formatDate(date: Date) {
  return format(date, "d MMM yyyy", { locale: localeId });
}

/** e.g. "12 Desember 2026". */
export function formatDateLong(date: Date) {
  return format(date, "d MMMM yyyy", { locale: localeId });
}

/** e.g. "Mei 2025". */
export function formatMonthLabel(date: Date) {
  return format(date, "MMMM yyyy", { locale: localeId });
}

/** e.g. "3 menit lalu". */
export function timeAgo(date: Date) {
  return `${formatDistanceToNowStrict(date, { locale: localeId })} lalu`;
}

import { formatDistanceToNowStrict } from "date-fns";
import { id as localeId } from "date-fns/locale";
import {
  wibDateKey,
  wibDateLabel,
  wibDateLongLabel,
  wibMonthLabel,
  wibTimeLabel,
} from "@/lib/utils/datetime";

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

/**
 * Rupiah for balances/sisa that may go negative: keeps the minus sign but
 * never adds a plus, e.g. -300000 -> "-Rp 300.000".
 */
export function formatRupiahBalance(value: number) {
  return value < 0 ? `-${formatRupiah(value)}` : formatRupiah(value);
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

function shiftDateKey(key: string, days: number) {
  const [year, month, day] = key.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  return shifted.toISOString().slice(0, 10);
}

/** "Hari Ini", "Kemarin" or a formatted date (WIB). */
export function formatDayLabel(date: Date, now: Date = new Date()) {
  const key = wibDateKey(date);
  const today = wibDateKey(now);
  if (key === today) return "Hari Ini";
  if (key === shiftDateKey(today, -1)) return "Kemarin";
  return wibDateLabel(date);
}

/** e.g. "16:45" (WIB). */
export function formatTime(date: Date) {
  return wibTimeLabel(date);
}

/** e.g. "12 Des 2026" (WIB). */
export function formatDate(date: Date) {
  return wibDateLabel(date);
}

/** e.g. "12 Desember 2026" (WIB). */
export function formatDateLong(date: Date) {
  return wibDateLongLabel(date);
}

/** e.g. "Desember 2026" (WIB). */
export function formatMonthLabel(date: Date) {
  return wibMonthLabel(date);
}

/** e.g. "3 menit lalu". */
export function timeAgo(date: Date) {
  return `${formatDistanceToNowStrict(date, { locale: localeId })} lalu`;
}

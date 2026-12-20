/**
 * Timezone helpers. The app targets Indonesian users, so all display and
 * "which day is it" logic is anchored to WIB (Asia/Jakarta, UTC+7).
 * Vercel serverless functions run in UTC, hence the explicit offset math.
 */

export const APP_TIME_ZONE = "Asia/Jakarta";
export const WIB_OFFSET_MINUTES = 7 * 60;

export interface WibParts {
  year: number;
  /** 0-based, like Date#getMonth. */
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

/** Calendar parts of an instant, expressed in WIB. */
export function wibParts(date: Date = new Date()): WibParts {
  const shifted = new Date(date.getTime() + WIB_OFFSET_MINUTES * 60_000);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds(),
  };
}

/** Build an instant from WIB calendar parts (month may overflow, like Date). */
export function fromWib(parts: {
  year: number;
  month: number;
  day: number;
  hour?: number;
  minute?: number;
}): Date {
  return new Date(
    Date.UTC(
      parts.year,
      parts.month,
      parts.day,
      (parts.hour ?? 0) - 7,
      parts.minute ?? 0,
    ),
  );
}

/** YYYY-MM-DD in WIB — handy as a stable day key. */
export function wibDateKey(date: Date = new Date()): string {
  const p = wibParts(date);
  return `${p.year}-${String(p.month + 1).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

/** "16:45" in WIB. */
export function wibTimeLabel(date: Date): string {
  const p = wibParts(date);
  return `${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`;
}

/** "12 Des 2026" in WIB. */
export function wibDateLabel(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: APP_TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

/** "12 Desember 2026" in WIB. */
export function wibDateLongLabel(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: APP_TIME_ZONE,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

/** "Desember 2026" in WIB. */
export function wibMonthLabel(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: APP_TIME_ZONE,
    month: "long",
    year: "numeric",
  }).format(date);
}

/** Shift an instant by whole calendar days in WIB. */
export function addWibDays(date: Date, days: number): Date {
  const p = wibParts(date);
  return fromWib({ ...p, day: p.day + days });
}

/** `YYYY-MM-DDTHH:mm` in WIB for `<input type="datetime-local">`. */
export function wibDateTimeInputValue(date: Date = new Date()): string {
  const p = wibParts(date);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${p.year}-${pad(p.month + 1)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
}

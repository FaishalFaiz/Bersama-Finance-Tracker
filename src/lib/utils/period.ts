import { fromWib, wibMonthLabel, wibParts } from "@/lib/utils/datetime";

export interface DateRange {
  start: string;
  end: string;
  label: string;
}

/** Current WIB calendar month as an ISO range plus a human label ("Desember 2026"). */
export function currentMonthRange(date = new Date()): DateRange {
  const { year, month } = wibParts(date);
  const start = fromWib({ year, month, day: 1 });
  const end = fromWib({ year, month: month + 1, day: 1 });

  return {
    start: start.toISOString(),
    end: end.toISOString(),
    label: wibMonthLabel(start),
  };
}

/** A specific WIB calendar month (month is 0-based, like Date#getMonth). */
export function monthRange(year: number, month: number): DateRange {
  const start = fromWib({ year, month, day: 1 });
  const end = fromWib({ year, month: month + 1, day: 1 });

  return {
    start: start.toISOString(),
    end: end.toISOString(),
    label: wibMonthLabel(start),
  };
}

/** Previous WIB calendar month. */
export function previousMonthRange(date = new Date()): DateRange {
  const { year, month } = wibParts(date);
  return monthRange(year, month - 1);
}

/**
 * Parse a report period argument from chat:
 * "" / "bulan_ini" → current month, "bulan_lalu" → previous, "2026-11" → that month.
 */
export function parseMonthArgument(argument: string): DateRange | null {
  const value = argument.trim().toLowerCase();
  if (!value || ["ini", "bulan_ini", "bulan ini", "sekarang"].includes(value)) {
    return currentMonthRange();
  }
  if (["lalu", "bulan_lalu", "bulan lalu", "kemarin"].includes(value)) {
    return previousMonthRange();
  }

  const match = /^(\d{4})-(\d{1,2})$/.exec(value);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    if (month >= 0 && month <= 11 && year >= 2000 && year <= 2100) {
      return monthRange(year, month);
    }
  }

  return null;
}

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

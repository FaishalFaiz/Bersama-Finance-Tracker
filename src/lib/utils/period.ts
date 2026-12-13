import { formatMonthLabel } from "@/lib/utils/format";

export interface DateRange {
  start: string;
  end: string;
  label: string;
}

/** Current calendar month as an ISO range plus a human label ("Desember 2026"). */
export function currentMonthRange(date = new Date()): DateRange {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 1);

  return {
    start: start.toISOString(),
    end: end.toISOString(),
    label: formatMonthLabel(start),
  };
}

import { format, subDays, subMonths, subYears, parseISO } from "date-fns";
import type { RangeKey } from "@/types";

export function todayStr(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export function getRangeStart(rangeKey: RangeKey, allStart?: string): string {
  const today = new Date();
  switch (rangeKey) {
    case "1W":
      return format(subDays(today, 6), "yyyy-MM-dd");
    case "1M":
      return format(subMonths(today, 1), "yyyy-MM-dd");
    case "3M":
      return format(subMonths(today, 3), "yyyy-MM-dd");
    case "1Y":
      return format(subYears(today, 1), "yyyy-MM-dd");
    case "ALL":
      return allStart ?? format(subYears(today, 5), "yyyy-MM-dd");
  }
}

export function formatDateLabel(date: string, rangeKey: RangeKey): string {
  const d = parseISO(date);
  if (rangeKey === "1W") return format(d, "EEE");
  if (rangeKey === "1M") return format(d, "MMM d");
  if (rangeKey === "3M") return format(d, "MMM d");
  return format(d, "MMM ''yy");
}

export function formatDisplayDate(date: string): string {
  return format(parseISO(date), "MMM d, yyyy");
}

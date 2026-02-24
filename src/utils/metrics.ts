import { format, subDays, parseISO, startOfDay } from "date-fns";
import type { WeightEntry } from "@/types";

export function computeStreakFromEntries(entries: WeightEntry[]): number {
  if (entries.length === 0) return 0;
  const today = format(startOfDay(new Date()), "yyyy-MM-dd");
  const dateSet = new Set(entries.map((e) => e.date));

  let streak = 0;
  let current = today;
  while (dateSet.has(current)) {
    streak++;
    current = format(subDays(parseISO(current), 1), "yyyy-MM-dd");
  }
  return streak;
}

export function computeWeeklyChangeFromEntries(
  entries: WeightEntry[]
): number | null {
  if (entries.length < 2) return null;
  const today = format(startOfDay(new Date()), "yyyy-MM-dd");
  const todayEntry = entries.find((e) => e.date === today);
  if (!todayEntry) return null;

  const sevenDaysAgo = format(subDays(parseISO(today), 7), "yyyy-MM-dd");
  const olderEntries = entries.filter((e) => e.date <= sevenDaysAgo);
  if (olderEntries.length === 0) return null;

  const closest = olderEntries[olderEntries.length - 1];
  return todayEntry.weight_kg - closest.weight_kg;
}

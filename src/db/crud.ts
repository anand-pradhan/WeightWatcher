import { v4 as uuidv4 } from "uuid";
import { db } from "./db";
import type {
  WeightEntry,
  FoodEntry,
  FoodTotals,
  AppSettings,
  DayFoodTrend,
} from "@/types";
import { computeFoodTotals } from "@/utils/food";
import {
  eachDayOfInterval,
  format,
  parseISO,
  subDays,
  subMonths,
  subYears,
  startOfDay,
} from "date-fns";

// ─── Weight ──────────────────────────────────────────────────────────────────

export async function upsertWeightEntry(
  date: string,
  weight_kg: number
): Promise<WeightEntry> {
  const existing = await db.weight_entries
    .where("date")
    .equals(date)
    .first();

  if (existing) {
    await db.weight_entries.update(existing.id, { weight_kg });
    return { ...existing, weight_kg };
  }

  const entry: WeightEntry = {
    id: uuidv4(),
    date,
    weight_kg,
    created_at: Date.now(),
  };
  await db.weight_entries.add(entry);
  return entry;
}

export async function listWeightEntries(
  rangeKey?: string
): Promise<WeightEntry[]> {
  const today = new Date();
  let startDate: Date | null = null;

  switch (rangeKey) {
    case "1W":
      startDate = subDays(today, 7);
      break;
    case "1M":
      startDate = subMonths(today, 1);
      break;
    case "3M":
      startDate = subMonths(today, 3);
      break;
    case "1Y":
      startDate = subYears(today, 1);
      break;
    default:
      startDate = null;
  }

  let entries = await db.weight_entries.orderBy("date").toArray();

  if (startDate) {
    const startStr = format(startDate, "yyyy-MM-dd");
    entries = entries.filter((e) => e.date >= startStr);
  }

  return entries;
}

export async function deleteWeightEntry(id: string): Promise<void> {
  await db.weight_entries.delete(id);
}

// ─── Food ─────────────────────────────────────────────────────────────────────

export async function addFoodEntry(
  data: Omit<FoodEntry, "id" | "created_at">
): Promise<FoodEntry> {
  const entry: FoodEntry = {
    id: uuidv4(),
    ...data,
    created_at: Date.now(),
  };
  await db.food_entries.add(entry);
  return entry;
}

export async function updateFoodEntry(
  id: string,
  data: Partial<Omit<FoodEntry, "id" | "created_at">>
): Promise<void> {
  await db.food_entries.update(id, data);
}

export async function deleteFoodEntry(id: string): Promise<void> {
  await db.food_entries.delete(id);
}

export async function listFoodEntriesByDate(
  date: string
): Promise<FoodEntry[]> {
  return db.food_entries.where("date").equals(date).toArray();
}

export { computeFoodTotals } from "@/utils/food";

export async function getFoodTotalsByDate(date: string): Promise<FoodTotals> {
  const entries = await listFoodEntriesByDate(date);
  return computeFoodTotals(entries);
}

export async function getFoodTrendByRange(
  start: string,
  end: string
): Promise<DayFoodTrend[]> {
  const allEntries = await db.food_entries
    .where("date")
    .between(start, end, true, true)
    .toArray();

  const byDate: Record<string, FoodEntry[]> = {};
  for (const e of allEntries) {
    if (!byDate[e.date]) byDate[e.date] = [];
    byDate[e.date].push(e);
  }

  const days = eachDayOfInterval({
    start: parseISO(start),
    end: parseISO(end),
  });

  return days.map((day) => {
    const date = format(day, "yyyy-MM-dd");
    const entries = byDate[date] || [];
    const totals = computeFoodTotals(entries);
    return { date, ...totals };
  });
}

// ─── Settings ─────────────────────────────────────────────────────────────────

const DEFAULT_SETTINGS: AppSettings = {
  id: "singleton",
  preferred_unit: "lb",
  display_orange_as_red: true,
  daily_calorie_target: 2000,
  created_at: Date.now(),
};

export async function getSettings(): Promise<AppSettings> {
  const s = await db.settings.get("singleton");
  return s ?? DEFAULT_SETTINGS;
}

export async function updateSettings(
  data: Partial<Omit<AppSettings, "id" | "created_at">>
): Promise<void> {
  const existing = await db.settings.get("singleton");
  if (existing) {
    await db.settings.update("singleton", data);
  } else {
    await db.settings.add({ ...DEFAULT_SETTINGS, ...data });
  }
}

// ─── Derived Metrics ──────────────────────────────────────────────────────────

export async function computeStreak(): Promise<number> {
  const entries = await db.weight_entries.orderBy("date").toArray();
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

export async function computeWeeklyChange(): Promise<number | null> {
  const entries = await db.weight_entries.orderBy("date").toArray();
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

// ─── Export/Import ────────────────────────────────────────────────────────────

export async function exportData() {
  const weight_entries = await db.weight_entries.toArray();
  const food_entries = await db.food_entries.toArray();
  const settings = await db.settings.toArray();
  return { weight_entries, food_entries, settings };
}

export async function importData(data: {
  weight_entries?: WeightEntry[];
  food_entries?: FoodEntry[];
  settings?: AppSettings[];
}) {
  if (data.weight_entries?.length) {
    await db.weight_entries.bulkPut(data.weight_entries);
  }
  if (data.food_entries?.length) {
    await db.food_entries.bulkPut(data.food_entries);
  }
  if (data.settings?.length) {
    await db.settings.bulkPut(data.settings);
  }
}

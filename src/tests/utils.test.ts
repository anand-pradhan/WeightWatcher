import { describe, it, expect } from "vitest";
import { kgToLb, lbToKg, parseWeightToKg, displayWeightValue } from "@/utils/weight";
import { computeFoodTotals } from "@/utils/food";
import { detectFoodColor } from "@/utils/foodColorDetection";
import { splitBarValues, calcDayRecommendation, CALORIE_TARGETS, DAILY_CALORIE_TARGET } from "@/utils/recommendations";
import type { FoodEntry, DayFoodTrend } from "@/types";

// ─── Unit Conversion ──────────────────────────────────────────────────────────

describe("weight conversions", () => {
  it("converts kg to lb", () => {
    expect(kgToLb(1)).toBeCloseTo(2.20462);
    expect(kgToLb(75)).toBeCloseTo(165.347);
    expect(kgToLb(0)).toBe(0);
  });

  it("converts lb to kg", () => {
    expect(lbToKg(2.20462)).toBeCloseTo(1, 3);
    expect(lbToKg(165)).toBeCloseTo(74.843, 1);
  });

  it("round-trips within 0.01 kg", () => {
    const kg = 74.5;
    expect(lbToKg(kgToLb(kg))).toBeCloseTo(kg, 3);
  });

  it("parseWeightToKg returns same value for kg unit", () => {
    expect(parseWeightToKg(70, "kg")).toBe(70);
  });

  it("parseWeightToKg converts lb to kg", () => {
    expect(parseWeightToKg(154.324, "lb")).toBeCloseTo(70, 1);
  });

  it("displayWeightValue returns kg when unit is kg", () => {
    expect(displayWeightValue(70.5, "kg")).toBe(70.5);
  });

  it("displayWeightValue converts to lb when unit is lb", () => {
    expect(displayWeightValue(70, "lb")).toBeCloseTo(154.3, 0);
  });
});

// ─── Food Totals ──────────────────────────────────────────────────────────────

const makeEntry = (
  color: FoodEntry["color"],
  calories: number,
  portions: number
): FoodEntry => ({
  id: "x",
  date: "2024-01-01",
  color,
  calories,
  portions,
  description: "",
  created_at: 0,
});

describe("computeFoodTotals", () => {
  it("returns zeros for empty entries", () => {
    const totals = computeFoodTotals([]);
    expect(totals.totalCalories).toBe(0);
    expect(totals.totalPortions).toBe(0);
    expect(totals.caloriesByColor.green).toBe(0);
  });

  it("computes totalCalories as calories * portions", () => {
    const entries = [makeEntry("green", 200, 2), makeEntry("yellow", 300, 1)];
    const totals = computeFoodTotals(entries);
    expect(totals.totalCalories).toBe(700); // 200*2 + 300*1
  });

  it("computes totalPortions as sum of portions", () => {
    const entries = [makeEntry("green", 200, 2), makeEntry("orange", 100, 3)];
    const totals = computeFoodTotals(entries);
    expect(totals.totalPortions).toBe(5);
  });

  it("groups calories by color", () => {
    const entries = [
      makeEntry("green", 100, 2),
      makeEntry("green", 50, 1),
      makeEntry("yellow", 200, 1),
      makeEntry("orange", 300, 2),
    ];
    const totals = computeFoodTotals(entries);
    expect(totals.caloriesByColor.green).toBe(250); // 100*2 + 50*1
    expect(totals.caloriesByColor.yellow).toBe(200);
    expect(totals.caloriesByColor.orange).toBe(600);
  });

  it("groups portions by color", () => {
    const entries = [
      makeEntry("green", 100, 2),
      makeEntry("yellow", 200, 3),
      makeEntry("orange", 300, 1),
    ];
    const totals = computeFoodTotals(entries);
    expect(totals.portionsByColor.green).toBe(2);
    expect(totals.portionsByColor.yellow).toBe(3);
    expect(totals.portionsByColor.orange).toBe(1);
  });
});

// ─── Food Color Detection ─────────────────────────────────────────────────────

describe("detectFoodColor", () => {
  it("returns null for empty string", () => {
    expect(detectFoodColor("")).toBeNull();
  });

  it("returns null for very short input", () => {
    expect(detectFoodColor("a")).toBeNull();
  });

  it("detects green for cucumber (exact match)", () => {
    expect(detectFoodColor("cucumber")?.color).toBe("green");
    expect(detectFoodColor("cucumber")?.confidence).toBe("high");
  });

  it("detects green for spinach", () => {
    expect(detectFoodColor("spinach")?.color).toBe("green");
  });

  it("detects green for apple", () => {
    expect(detectFoodColor("apple")?.color).toBe("green");
  });

  it("detects yellow for chicken", () => {
    expect(detectFoodColor("chicken")?.color).toBe("yellow");
  });

  it("detects yellow for salmon", () => {
    expect(detectFoodColor("salmon")?.color).toBe("yellow");
  });

  it("detects orange for almonds (nuts are Red per Noom chart)", () => {
    expect(detectFoodColor("almonds")?.color).toBe("orange");
  });

  it("detects orange for bacon", () => {
    expect(detectFoodColor("bacon")?.color).toBe("orange");
  });

  it("detects orange for chocolate cake (multi-word partial)", () => {
    const result = detectFoodColor("chocolate cake");
    expect(result?.color).toBe("orange");
  });

  it("detects orange for pizza", () => {
    expect(detectFoodColor("pizza")?.color).toBe("orange");
  });

  it("detects green via partial description match", () => {
    expect(detectFoodColor("grilled broccoli")?.color).toBe("green");
  });

  it("detects yellow via partial description match", () => {
    expect(detectFoodColor("baked salmon fillet")?.color).toBe("yellow");
  });

  it("is case-insensitive", () => {
    expect(detectFoodColor("CUCUMBER")?.color).toBe("green");
    expect(detectFoodColor("Bacon")?.color).toBe("orange");
  });
});

// ─── Recommendations ──────────────────────────────────────────────────────────

const makeTrend = (
  green: number,
  yellow: number,
  orange: number,
  metric: "calories" | "portions" = "calories"
): DayFoodTrend => ({
  date: "2024-01-01",
  totalCalories: green + yellow + orange,
  totalPortions: metric === "portions" ? green + yellow + orange : 3,
  caloriesByColor: { green, yellow, orange },
  portionsByColor: {
    green: metric === "portions" ? green : 1,
    yellow: metric === "portions" ? yellow : 1,
    orange: metric === "portions" ? orange : 1,
  },
});

describe("CALORIE_TARGETS — absolute values from 2000 cal/day", () => {
  it("green target is 1000 cal (50% of 2000)", () => {
    expect(CALORIE_TARGETS.green).toBe(1000);
  });
  it("yellow target is 600 cal (30% of 2000)", () => {
    expect(CALORIE_TARGETS.yellow).toBe(600);
  });
  it("orange target is 400 cal (20% of 2000)", () => {
    expect(CALORIE_TARGETS.orange).toBe(400);
  });
  it("targets sum to DAILY_CALORIE_TARGET", () => {
    expect(CALORIE_TARGETS.green + CALORIE_TARGETS.yellow + CALORIE_TARGETS.orange).toBe(DAILY_CALORIE_TARGET);
  });
});

describe("splitBarValues (calories mode — absolute targets)", () => {
  it("no excess when calories below absolute targets (1000/600/400)", () => {
    // Below all targets
    const trend = makeTrend(800, 400, 200);
    const split = splitBarValues(trend, "calories");
    expect(split.yellowExcess).toBe(0);
    expect(split.orangeExcess).toBe(0);
    expect(split.yellowOk).toBe(400);
    expect(split.orangeOk).toBe(200);
  });

  it("splits orange excess using absolute 400 cal target", () => {
    // orange = 600 cal → 200 cal over the 400 cal target
    const trend = makeTrend(1000, 600, 600);
    const split = splitBarValues(trend, "calories");
    expect(split.orangeOk).toBeCloseTo(400);
    expect(split.orangeExcess).toBeCloseTo(200);
  });

  it("splits yellow excess using absolute 600 cal target", () => {
    // yellow = 800 cal → 200 cal over the 600 cal target
    const trend = makeTrend(1000, 800, 300);
    const split = splitBarValues(trend, "calories");
    expect(split.yellowOk).toBeCloseTo(600);
    expect(split.yellowExcess).toBeCloseTo(200);
  });

  it("portions mode still uses proportional targets", () => {
    // total=10 portions: yellow=4 (40%) > 30% target → excess
    const trend = makeTrend(5, 4, 1, "portions");
    const split = splitBarValues(trend, "portions");
    // yellow target = 10 * 0.30 = 3
    expect(split.yellowOk).toBeCloseTo(3);
    expect(split.yellowExcess).toBeCloseTo(1);
  });
});

describe("calcDayRecommendation (calories mode — absolute 2000 cal targets)", () => {
  it("compliant when all colors within absolute targets", () => {
    // 800 green + 500 yellow + 350 orange — all under targets
    const trend = makeTrend(800, 500, 350);
    const rec = calcDayRecommendation(trend, "calories");
    expect(rec.isCompliant).toBe(true);
    expect(rec.hasAnyExcess).toBe(false);
  });

  it("flags orange excess vs 400 cal absolute target", () => {
    // orange = 600 cal → 200 cal over the 400 target
    const trend = makeTrend(1000, 500, 600);
    const rec = calcDayRecommendation(trend, "calories");
    expect(rec.orange.isExcess).toBe(true);
    expect(rec.orange.recommendedMax).toBe(CALORIE_TARGETS.orange); // 400
    expect(rec.orange.excessAmount).toBeCloseTo(200);
    expect(rec.isCompliant).toBe(false);
  });

  it("flags yellow excess vs 600 cal absolute target", () => {
    const trend = makeTrend(500, 800, 300);
    const rec = calcDayRecommendation(trend, "calories");
    expect(rec.yellow.isExcess).toBe(true);
    expect(rec.yellow.excessAmount).toBeCloseTo(200);
  });

  it("no excess for zero total day", () => {
    const trend = makeTrend(0, 0, 0);
    const rec = calcDayRecommendation(trend, "calories");
    expect(rec.orange.isExcess).toBe(false);
    expect(rec.isCompliant).toBe(false); // zero total = not compliant
  });

  it("portions mode still uses proportional targets", () => {
    // total=10 portions: orange=4 (40%) > 20% target of 10 = 2 portions
    const trend = makeTrend(4, 2, 4, "portions");
    const rec = calcDayRecommendation(trend, "portions");
    expect(rec.orange.isExcess).toBe(true);
    expect(rec.orange.recommendedMax).toBeCloseTo(2); // 20% of 10
    expect(rec.orange.excessAmount).toBeCloseTo(2);
  });
});

// ─── Streak ───────────────────────────────────────────────────────────────────
// (Pure logic test without DB — extracted from crud.ts logic)

import { format, subDays } from "date-fns";

function computeStreakFromDates(dateStrings: string[]): number {
  if (dateStrings.length === 0) return 0;
  const today = format(new Date(), "yyyy-MM-dd");
  const dateSet = new Set(dateStrings);
  let streak = 0;
  let current = today;
  while (dateSet.has(current)) {
    streak++;
    const d = new Date(current + "T00:00:00");
    const prev = subDays(d, 1);
    current = format(prev, "yyyy-MM-dd");
  }
  return streak;
}

describe("streak calculation", () => {
  it("returns 0 for no entries", () => {
    expect(computeStreakFromDates([])).toBe(0);
  });

  it("returns 0 if today not logged", () => {
    const yesterday = format(subDays(new Date(), 1), "yyyy-MM-dd");
    expect(computeStreakFromDates([yesterday])).toBe(0);
  });

  it("returns 1 if only today logged", () => {
    const today = format(new Date(), "yyyy-MM-dd");
    expect(computeStreakFromDates([today])).toBe(1);
  });

  it("returns correct streak for consecutive days", () => {
    const today = new Date();
    const dates = [0, 1, 2, 3].map((n) =>
      format(subDays(today, n), "yyyy-MM-dd")
    );
    expect(computeStreakFromDates(dates)).toBe(4);
  });

  it("breaks streak on gap", () => {
    const today = new Date();
    const dates = [0, 1, 3, 4].map((n) =>
      format(subDays(today, n), "yyyy-MM-dd")
    );
    expect(computeStreakFromDates(dates)).toBe(2);
  });
});

// ─── Weekly Change ────────────────────────────────────────────────────────────

import type { WeightEntry } from "@/types";
import { parseISO } from "date-fns";

function computeWeeklyChangeFromEntries(
  entries: WeightEntry[]
): number | null {
  if (entries.length < 2) return null;
  const today = format(new Date(), "yyyy-MM-dd");
  const todayEntry = entries.find((e) => e.date === today);
  if (!todayEntry) return null;
  const sevenDaysAgo = format(subDays(parseISO(today), 7), "yyyy-MM-dd");
  const olderEntries = entries.filter((e) => e.date <= sevenDaysAgo);
  if (olderEntries.length === 0) return null;
  const closest = olderEntries[olderEntries.length - 1];
  return todayEntry.weight_kg - closest.weight_kg;
}

const makeWeight = (daysAgo: number, kg: number): WeightEntry => ({
  id: "w",
  date: format(subDays(new Date(), daysAgo), "yyyy-MM-dd"),
  weight_kg: kg,
  created_at: 0,
});

describe("weeklyChange calculation", () => {
  it("returns null if fewer than 2 entries", () => {
    expect(computeWeeklyChangeFromEntries([])).toBeNull();
    expect(computeWeeklyChangeFromEntries([makeWeight(0, 70)])).toBeNull();
  });

  it("returns null if today not logged", () => {
    expect(
      computeWeeklyChangeFromEntries([makeWeight(1, 70), makeWeight(7, 72)])
    ).toBeNull();
  });

  it("computes positive change (gained weight)", () => {
    const entries = [makeWeight(0, 75), makeWeight(7, 70)];
    expect(computeWeeklyChangeFromEntries(entries)).toBeCloseTo(5);
  });

  it("computes negative change (lost weight)", () => {
    const entries = [makeWeight(0, 68), makeWeight(7, 72)];
    expect(computeWeeklyChangeFromEntries(entries)).toBeCloseTo(-4);
  });

  it("uses closest prior entry if 7-day entry missing", () => {
    const entries = [makeWeight(0, 70), makeWeight(8, 73)];
    expect(computeWeeklyChangeFromEntries(entries)).toBeCloseTo(-3);
  });
});

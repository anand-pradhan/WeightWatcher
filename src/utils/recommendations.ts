import type { FoodColor, DayFoodTrend, TrendMetric } from "@/types";

/** Recommended daily proportion for each color category */
export const RECOMMENDATIONS: Record<FoodColor, number> = {
  green:  0.30,  // 30%
  yellow: 0.45,  // 45%
  orange: 0.25,  // 25%
};

/** Default daily calorie budget (used as fallback when user hasn't set a preference) */
export const DEFAULT_DAILY_CALORIE_TARGET = 2000;

/**
 * Compute per-color absolute calorie targets for a given daily budget.
 *   Green  = 30% × target
 *   Yellow = 45% × target
 *   Orange = 25% × target
 */
export function getCalorieTargets(dailyTarget: number): Record<FoodColor, number> {
  return {
    green:  Math.round(dailyTarget * RECOMMENDATIONS.green),
    yellow: Math.round(dailyTarget * RECOMMENDATIONS.yellow),
    orange: Math.round(dailyTarget * RECOMMENDATIONS.orange),
  };
}

/** Backward-compat alias using the default 2000-cal budget */
export const DAILY_CALORIE_TARGET = DEFAULT_DAILY_CALORIE_TARGET;
export const CALORIE_TARGETS = getCalorieTargets(DEFAULT_DAILY_CALORIE_TARGET);

export interface ColorExcess {
  excessAmount: number;
  recommendedMax: number;
  actual: number;
  isExcess: boolean;
  actualFraction: number;
  actualPct: number;
  recommendedPct: number;
}

export interface DayRecommendation {
  date: string;
  green: ColorExcess;
  yellow: ColorExcess;
  orange: ColorExcess;
  hasAnyExcess: boolean;
  isCompliant: boolean;
}

/**
 * Calculate excess vs recommendation for a single day.
 *
 * Calories mode  → absolute targets derived from dailyTarget (1000/600/400 for 2000 cal)
 * Portions mode  → proportional targets (50% / 30% / 20% of day total)
 */
export function calcDayRecommendation(
  trend: DayFoodTrend,
  metric: TrendMetric,
  dailyTarget = DEFAULT_DAILY_CALORIE_TARGET,
): DayRecommendation {
  const targets = getCalorieTargets(dailyTarget);
  const total =
    metric === "calories" ? trend.totalCalories : trend.totalPortions;
  const byColor =
    metric === "calories" ? trend.caloriesByColor : trend.portionsByColor;

  function makeExcess(color: FoodColor): ColorExcess {
    const actual = byColor[color];
    const recommendedMax =
      metric === "calories"
        ? targets[color]                         // absolute: based on user's budget
        : total * RECOMMENDATIONS[color];        // proportional: %×total

    const excess = Math.max(0, actual - recommendedMax);
    return {
      actual,
      recommendedMax,
      excessAmount: excess,
      isExcess: excess > 0 && (metric === "calories" ? actual > 0 : total > 0),
      actualFraction: recommendedMax > 0 ? actual / recommendedMax : 0,
      actualPct: total > 0 ? actual / total : 0,
      recommendedPct: RECOMMENDATIONS[color],
    };
  }

  const result: DayRecommendation = {
    date: trend.date,
    green:  makeExcess("green"),
    yellow: makeExcess("yellow"),
    orange: makeExcess("orange"),
    hasAnyExcess: false,
    isCompliant: false,
  };

  result.hasAnyExcess = result.yellow.isExcess || result.orange.isExcess;
  result.isCompliant = !result.hasAnyExcess && total > 0;
  return result;
}

/**
 * Split bar values into "ok" and "excess" segments for the stacked bar chart.
 */
export function splitBarValues(
  trend: DayFoodTrend,
  metric: TrendMetric,
  dailyTarget = DEFAULT_DAILY_CALORIE_TARGET,
): {
  green: number;
  yellowOk: number;
  yellowExcess: number;
  orangeOk: number;
  orangeExcess: number;
} {
  const targets = getCalorieTargets(dailyTarget);
  const byColor =
    metric === "calories" ? trend.caloriesByColor : trend.portionsByColor;
  const total =
    metric === "calories" ? trend.totalCalories : trend.totalPortions;

  const yellowMax =
    metric === "calories" ? targets.yellow : total * RECOMMENDATIONS.yellow;
  const orangeMax =
    metric === "calories" ? targets.orange : total * RECOMMENDATIONS.orange;

  return {
    green:        byColor.green,
    yellowOk:     Math.min(byColor.yellow, yellowMax),
    yellowExcess: Math.max(0, byColor.yellow - yellowMax),
    orangeOk:     Math.min(byColor.orange, orangeMax),
    orangeExcess: Math.max(0, byColor.orange - orangeMax),
  };
}

/**
 * Aggregate compliance stats over a date range.
 */
export function calcRangeCompliance(
  trends: DayFoodTrend[],
  metric: TrendMetric,
  dailyTarget = DEFAULT_DAILY_CALORIE_TARGET,
): {
  compliantDays: number;
  totalActiveDays: number;
  compliancePct: number;
  avgExcessOrangePct: number;
  avgExcessYellowPct: number;
} {
  const activeDays = trends.filter((d) =>
    metric === "calories" ? d.totalCalories > 0 : d.totalPortions > 0
  );

  if (activeDays.length === 0) {
    return { compliantDays: 0, totalActiveDays: 0, compliancePct: 0, avgExcessOrangePct: 0, avgExcessYellowPct: 0 };
  }

  let compliantDays = 0;
  let totalExcessOrangePct = 0;
  let totalExcessYellowPct = 0;

  for (const d of activeDays) {
    const rec = calcDayRecommendation(d, metric, dailyTarget);
    if (rec.isCompliant) compliantDays++;
    if (rec.orange.isExcess) totalExcessOrangePct += (rec.orange.excessAmount / rec.orange.recommendedMax) * 100;
    if (rec.yellow.isExcess) totalExcessYellowPct += (rec.yellow.excessAmount / rec.yellow.recommendedMax) * 100;
  }

  return {
    compliantDays,
    totalActiveDays: activeDays.length,
    compliancePct: (compliantDays / activeDays.length) * 100,
    avgExcessOrangePct: totalExcessOrangePct / activeDays.length,
    avgExcessYellowPct: totalExcessYellowPct / activeDays.length,
  };
}

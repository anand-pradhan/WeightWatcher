import type { FoodEntry, FoodTotals, FoodColor } from "@/types";

export function computeFoodTotals(entries: FoodEntry[]): FoodTotals {
  const colors: FoodColor[] = ["green", "yellow", "orange"];
  const caloriesByColor: Record<FoodColor, number> = {
    green: 0,
    yellow: 0,
    orange: 0,
  };
  const portionsByColor: Record<FoodColor, number> = {
    green: 0,
    yellow: 0,
    orange: 0,
  };

  for (const e of entries) {
    caloriesByColor[e.color] += e.calories * e.portions;
    portionsByColor[e.color] += e.portions;
  }

  const totalCalories = colors.reduce((s, c) => s + caloriesByColor[c], 0);
  const totalPortions = colors.reduce((s, c) => s + portionsByColor[c], 0);

  return { totalCalories, totalPortions, caloriesByColor, portionsByColor };
}

"use client";
import { useMemo } from "react";
import { searchFoods, type FoodDbEntry } from "@/utils/foodDatabase";
import { useCustomFoods } from "@/hooks/useCustomFoods";
import { useMeals } from "@/hooks/useMeals";
import type { CustomFood, Meal } from "@/types";

export type SearchResultFood = {
  type: "builtin";
  entry: FoodDbEntry;
};
export type SearchResultCustom = {
  type: "custom";
  entry: CustomFood;
};
export type SearchResultMeal = {
  type: "meal";
  entry: Meal;
};

export type UnifiedSearchResult = SearchResultFood | SearchResultCustom | SearchResultMeal;

function matchesQuery(name: string, query: string): boolean {
  const q = query.toLowerCase();
  const n = name.toLowerCase();
  return n.includes(q);
}

export function useUnifiedSearch(query: string, limit = 10): UnifiedSearchResult[] {
  const { data: customFoods = [] } = useCustomFoods();
  const { data: meals = [] } = useMeals();

  return useMemo(() => {
    const q = query.trim();
    if (q.length === 0) return [];

    const results: UnifiedSearchResult[] = [];

    // 1. Saved meals first (user's own creations)
    meals
      .filter((m) => matchesQuery(m.name, q))
      .slice(0, 3)
      .forEach((m) => results.push({ type: "meal", entry: m }));

    // 2. Custom foods (user's own entries)
    customFoods
      .filter((f) => matchesQuery(f.name, q))
      .slice(0, 4)
      .forEach((f) => results.push({ type: "custom", entry: f }));

    // 3. Built-in database
    const builtinSlots = Math.max(0, limit - results.length);
    searchFoods(q, builtinSlots).forEach((e) =>
      results.push({ type: "builtin", entry: e })
    );

    return results.slice(0, limit);
  }, [query, customFoods, meals, limit]);
}

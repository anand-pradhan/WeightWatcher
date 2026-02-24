export type FoodColor = "green" | "yellow" | "orange";
export type WeightUnit = "lb" | "kg";

export interface User {
  id: string;
  username: string;
  display_name: string;
  password_hash: string;
  created_at: number;
}

export interface WeightEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weight_kg: number;
  created_at: number;
}

export interface FoodEntry {
  id: string;
  date: string; // YYYY-MM-DD
  color: FoodColor;
  calories: number;
  portions: number;
  description: string;
  created_at: number;
}

export interface AppSettings {
  id: string; // user_id in multi-user mode
  preferred_unit: WeightUnit;
  display_orange_as_red: boolean;
  daily_calorie_target: number; // per-user daily budget (default 2000)
  created_at: number;
}

export interface FoodTotals {
  totalCalories: number;
  totalPortions: number;
  caloriesByColor: Record<FoodColor, number>;
  portionsByColor: Record<FoodColor, number>;
}

export interface DayFoodTrend {
  date: string;
  totalCalories: number;
  totalPortions: number;
  caloriesByColor: Record<FoodColor, number>;
  portionsByColor: Record<FoodColor, number>;
}

export type TrendMetric = "calories" | "portions";
export type RangeKey = "1W" | "1M" | "3M" | "1Y" | "ALL";

// ─── Custom food inventory ────────────────────────────────────────────────────
export interface PortionOption {
  label: string;
  calories: number;
}

export interface CustomFood {
  id: string;
  name: string;
  color: FoodColor;
  portions: PortionOption[];
  default_portion?: string;
  created_at: number;
}

// ─── Saved meals ──────────────────────────────────────────────────────────────
export interface MealItem {
  color: FoodColor;
  calories: number;
  portions: number;
  description: string;
}

export interface Meal {
  id: string;
  name: string;
  items: MealItem[];
  created_at: number;
}

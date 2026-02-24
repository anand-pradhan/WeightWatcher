"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { todayStr, getRangeStart } from "@/utils/dates";
import { computeFoodTotals } from "@/utils/food";
import type { FoodEntry, FoodTotals, DayFoodTrend, RangeKey } from "@/types";

// ─── Fetchers ─────────────────────────────────────────────────────────────────

async function fetchFoodByDate(date: string): Promise<FoodEntry[]> {
  const res = await fetch(`/api/food?date=${date}`);
  if (!res.ok) throw new Error("Failed to fetch food entries");
  return res.json();
}

async function fetchFoodTrend(start: string, end: string): Promise<DayFoodTrend[]> {
  const res = await fetch(`/api/food?start=${start}&end=${end}`);
  if (!res.ok) throw new Error("Failed to fetch food trend");
  return res.json();
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useFoodEntries(date: string) {
  return useQuery({
    queryKey: ["food-entries", date],
    queryFn: () => fetchFoodByDate(date),
  });
}

export function useFoodTotals(date: string) {
  return useQuery<FoodTotals>({
    queryKey: ["food-totals", date],
    queryFn: async () => {
      const entries = await fetchFoodByDate(date);
      return computeFoodTotals(entries);
    },
  });
}

export function useFoodTrend(rangeKey: RangeKey) {
  const today = todayStr();
  const start = getRangeStart(rangeKey);

  return useQuery({
    queryKey: ["food-trend", rangeKey, start, today],
    queryFn: () => fetchFoodTrend(start, today),
  });
}

export function useAddFood() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<FoodEntry, "id" | "created_at">) =>
      fetch("/api/food", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then((r) => {
        if (!r.ok) throw new Error("Failed to add food entry");
        return r.json() as Promise<FoodEntry>;
      }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["food-entries", vars.date] });
      qc.invalidateQueries({ queryKey: ["food-totals", vars.date] });
      qc.invalidateQueries({ queryKey: ["food-trend"] });
    },
  });
}

export function useUpdateFood() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Partial<Omit<FoodEntry, "id" | "created_at">>;
    }) =>
      fetch(`/api/food/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then((r) => {
        if (!r.ok) throw new Error("Failed to update food entry");
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["food-entries"] });
      qc.invalidateQueries({ queryKey: ["food-totals"] });
      qc.invalidateQueries({ queryKey: ["food-trend"] });
    },
  });
}

export function useDeleteFood() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      fetch(`/api/food/${id}`, { method: "DELETE" }).then((r) => {
        if (!r.ok) throw new Error("Failed to delete food entry");
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["food-entries"] });
      qc.invalidateQueries({ queryKey: ["food-totals"] });
      qc.invalidateQueries({ queryKey: ["food-trend"] });
    },
  });
}

export function useTodayFoodTotals() {
  return useFoodTotals(todayStr());
}

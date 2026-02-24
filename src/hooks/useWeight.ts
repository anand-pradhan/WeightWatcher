"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  computeStreakFromEntries,
  computeWeeklyChangeFromEntries,
} from "@/utils/metrics";
import type { WeightEntry, RangeKey } from "@/types";

// ─── Fetchers ─────────────────────────────────────────────────────────────────

async function fetchWeightEntries(range?: RangeKey): Promise<WeightEntry[]> {
  const url = range ? `/api/weight?range=${range}` : `/api/weight`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch weight entries");
  return res.json();
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useWeightEntries(rangeKey: RangeKey = "ALL") {
  return useQuery({
    queryKey: ["weight-entries", rangeKey],
    queryFn: () => fetchWeightEntries(rangeKey),
  });
}

export function useTodayWeight() {
  return useQuery({
    queryKey: ["weight-today"],
    queryFn: async () => {
      // Use local date to avoid UTC vs local timezone mismatch
      const today = new Intl.DateTimeFormat("en-CA").format(new Date());
      const entries = await fetchWeightEntries();
      return entries.find((e) => e.date === today) ?? null;
    },
  });
}

export function useStreak() {
  return useQuery({
    queryKey: ["streak"],
    queryFn: async () => {
      const entries = await fetchWeightEntries();
      return computeStreakFromEntries(entries);
    },
  });
}

export function useWeeklyChange() {
  return useQuery({
    queryKey: ["weekly-change"],
    queryFn: async () => {
      const entries = await fetchWeightEntries();
      return computeWeeklyChangeFromEntries(entries);
    },
  });
}

export function useUpsertWeight() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ date, weight_kg }: { date: string; weight_kg: number }) =>
      fetch("/api/weight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, weight_kg }),
      }).then((r) => {
        if (!r.ok) throw new Error("Failed to save weight");
        return r.json() as Promise<WeightEntry>;
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["weight-entries"] });
      qc.invalidateQueries({ queryKey: ["weight-today"] });
      qc.invalidateQueries({ queryKey: ["streak"] });
      qc.invalidateQueries({ queryKey: ["weekly-change"] });
    },
  });
}

export function useDeleteWeight() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      fetch(`/api/weight/${id}`, { method: "DELETE" }).then((r) => {
        if (!r.ok) throw new Error("Failed to delete weight entry");
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["weight-entries"] });
      qc.invalidateQueries({ queryKey: ["weight-today"] });
      qc.invalidateQueries({ queryKey: ["streak"] });
      qc.invalidateQueries({ queryKey: ["weekly-change"] });
    },
  });
}

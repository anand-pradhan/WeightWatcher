"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Meal, MealItem } from "@/types";

const QK = ["meals"] as const;

async function fetchMeals(): Promise<Meal[]> {
  const res = await fetch("/api/meals");
  if (!res.ok) return [];
  return res.json();
}

export function useMeals() {
  return useQuery({ queryKey: QK, queryFn: fetchMeals, staleTime: 60_000 });
}

export function useCreateMeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; items: MealItem[] }) =>
      fetch("/api/meals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then((r) => {
        if (!r.ok) throw new Error("Failed to create meal");
        return r.json() as Promise<Meal>;
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK }),
  });
}

export function useUpdateMeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<{ name: string; items: MealItem[] }> }) =>
      fetch(`/api/meals/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then((r) => {
        if (!r.ok) throw new Error("Failed to update meal");
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK }),
  });
}

export function useDeleteMeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      fetch(`/api/meals/${id}`, { method: "DELETE" }).then((r) => {
        if (!r.ok) throw new Error("Failed to delete meal");
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK }),
  });
}

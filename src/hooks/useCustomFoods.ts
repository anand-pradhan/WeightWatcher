"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { CustomFood, PortionOption } from "@/types";

const QK = ["custom-foods"] as const;

async function fetchCustomFoods(): Promise<CustomFood[]> {
  const res = await fetch("/api/custom-foods");
  if (!res.ok) return [];
  return res.json();
}

export function useCustomFoods() {
  return useQuery({ queryKey: QK, queryFn: fetchCustomFoods, staleTime: 60_000 });
}

export function useCreateCustomFood() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      name: string;
      color: string;
      portions?: PortionOption[];
      default_portion?: string;
    }) =>
      fetch("/api/custom-foods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then((r) => {
        if (!r.ok) throw new Error("Failed to create custom food");
        return r.json() as Promise<CustomFood>;
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK }),
  });
}

export function useUpdateCustomFood() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Partial<{ name: string; color: string; portions: PortionOption[]; default_portion: string }>;
    }) =>
      fetch(`/api/custom-foods/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then((r) => {
        if (!r.ok) throw new Error("Failed to update custom food");
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK }),
  });
}

export function useDeleteCustomFood() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      fetch(`/api/custom-foods/${id}`, { method: "DELETE" }).then((r) => {
        if (!r.ok) throw new Error("Failed to delete custom food");
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK }),
  });
}

"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { AppSettings } from "@/types";

export const DEFAULT_SETTINGS: AppSettings = {
  id: "singleton",
  preferred_unit: "lb",
  display_orange_as_red: true,
  daily_calorie_target: 2000,
  created_at: Date.now(),
};

export function useSettings() {
  return useQuery({
    queryKey: ["settings"],
    queryFn: async (): Promise<AppSettings> => {
      const res = await fetch("/api/settings");
      if (!res.ok) return DEFAULT_SETTINGS;
      return res.json();
    },
    staleTime: 30_000,
  });
}

type SettingsUpdate = Partial<Pick<AppSettings, "preferred_unit" | "display_orange_as_red" | "daily_calorie_target">>;

export function useUpdateSettings() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (data: SettingsUpdate) => {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as { error?: string }).error ?? "Failed to update settings");
      }
    },

    // Optimistic update: apply immediately so the UI responds on click.
    // KEY FIX: fall back to DEFAULT_SETTINGS when the query hasn't loaded yet
    // (old === undefined), otherwise the spread was silently a no-op.
    onMutate: async (newData) => {
      await qc.cancelQueries({ queryKey: ["settings"] });
      const previous = qc.getQueryData<AppSettings>(["settings"]);
      qc.setQueryData<AppSettings>(["settings"], (old) => ({
        ...(old ?? DEFAULT_SETTINGS),
        ...newData,
      }));
      return { previous };
    },

    onError: (_err, _vars, ctx) => {
      // Roll back the optimistic update on API failure
      qc.setQueryData(["settings"], ctx?.previous ?? DEFAULT_SETTINGS);
    },

    onSettled: () => {
      // Re-sync with server truth
      qc.invalidateQueries({ queryKey: ["settings"] });
    },
  });
}

import type { WeightUnit } from "@/types";

export function kgToLb(kg: number): number {
  return kg * 2.20462;
}

export function lbToKg(lb: number): number {
  return lb / 2.20462;
}

export function formatWeight(kg: number, unit: WeightUnit): string {
  if (unit === "lb") {
    return `${kgToLb(kg).toFixed(1)} lb`;
  }
  return `${kg.toFixed(1)} kg`;
}

export function parseWeightToKg(value: number, unit: WeightUnit): number {
  return unit === "lb" ? lbToKg(value) : value;
}

export function displayWeightValue(kg: number, unit: WeightUnit): number {
  return unit === "lb" ? parseFloat(kgToLb(kg).toFixed(1)) : parseFloat(kg.toFixed(1));
}

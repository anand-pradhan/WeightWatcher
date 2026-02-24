import type { FoodColor } from "@/types";

export const COLOR_HEX: Record<FoodColor, string> = {
  green: "#2ECC71",
  yellow: "#F1C40F",
  orange: "#E67E22",
};

export const COLOR_BG: Record<FoodColor, string> = {
  green: "bg-[#2ECC71]/15",
  yellow: "bg-[#F1C40F]/15",
  orange: "bg-[#E67E22]/15",
};

export const COLOR_TEXT: Record<FoodColor, string> = {
  green: "text-[#27ae60]",
  yellow: "text-[#d4ac0d]",
  orange: "text-[#d35400]",
};

export const COLOR_BORDER: Record<FoodColor, string> = {
  green: "border-[#2ECC71]",
  yellow: "border-[#F1C40F]",
  orange: "border-[#E67E22]",
};

export function getColorLabel(
  color: FoodColor,
  displayOrangeAsRed: boolean
): string {
  if (color === "orange" && displayOrangeAsRed) return "Red";
  return color.charAt(0).toUpperCase() + color.slice(1);
}

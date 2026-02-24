import { cn } from "@/lib/utils";
import { COLOR_HEX } from "@/utils/colors";
import type { FoodColor } from "@/types";

interface ColorDotProps {
  color: FoodColor;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZES = { sm: "w-2 h-2", md: "w-3 h-3", lg: "w-4 h-4" };

export function ColorDot({ color, size = "md", className }: ColorDotProps) {
  return (
    <span
      className={cn("inline-block rounded-full flex-shrink-0", SIZES[size], className)}
      style={{ backgroundColor: COLOR_HEX[color] }}
      aria-hidden
    />
  );
}

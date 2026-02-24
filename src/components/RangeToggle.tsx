"use client";
import { cn } from "@/lib/utils";
import type { RangeKey } from "@/types";

interface RangeToggleProps {
  ranges: RangeKey[];
  value: RangeKey;
  onChange: (v: RangeKey) => void;
  className?: string;
}

export function RangeToggle({
  ranges,
  value,
  onChange,
  className,
}: RangeToggleProps) {
  return (
    <div className={cn("flex items-center gap-1", className)}>
      {ranges.map((r) => (
        <button
          key={r}
          onClick={() => onChange(r)}
          className={cn(
            "px-3 py-1 text-xs font-semibold rounded-lg transition-all duration-150",
            value === r
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted"
          )}
          aria-pressed={value === r}
        >
          {r}
        </button>
      ))}
    </div>
  );
}

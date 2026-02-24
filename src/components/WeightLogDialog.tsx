"use client";
import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useUpsertWeight } from "@/hooks/useWeight";
import { useSettings } from "@/hooks/useSettings";
import { parseWeightToKg, displayWeightValue } from "@/utils/weight";
import { todayStr } from "@/utils/dates";

interface WeightLogDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingWeight?: number | null; // in kg
  date?: string;
}

const RANGE = {
  lb: { min: 50, max: 500, step: 0.1 },
  kg: { min: 20, max: 250, step: 0.1 },
};

export function WeightLogDialog({
  open,
  onOpenChange,
  existingWeight,
  date = todayStr(),
}: WeightLogDialogProps) {
  const { data: settings } = useSettings();
  const unit = settings?.preferred_unit ?? "lb";
  const upsert = useUpsertWeight();
  const range = RANGE[unit];

  const defaultValue = unit === "lb" ? 165 : 75;

  const [value, setValue] = useState<number>(defaultValue);
  const [dateValue, setDateValue] = useState(date);

  useEffect(() => {
    if (open) {
      setDateValue(date);
      if (existingWeight != null) {
        setValue(parseFloat(displayWeightValue(existingWeight, unit).toFixed(1)));
      } else {
        setValue(defaultValue);
      }
    }
  }, [open, existingWeight, date, unit, defaultValue]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isNaN(value) || value <= 0) return;
    const kg = parseWeightToKg(value, unit);
    await upsert.mutateAsync({ date: dateValue, weight_kg: kg });
    onOpenChange(false);
  }

  function handleInputChange(raw: string) {
    const num = parseFloat(raw);
    if (!isNaN(num)) {
      setValue(Math.min(Math.max(num, range.min), range.max));
    } else {
      // Allow typing intermediate values (empty, minus, etc.)
      setValue(NaN);
    }
  }

  const displayVal = isNaN(value) ? "" : value.toFixed(1);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Log Weight</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 mt-2">
          {/* Date */}
          <div className="space-y-1.5">
            <Label htmlFor="wlog-date">Date</Label>
            <Input
              id="wlog-date"
              type="date"
              value={dateValue}
              onChange={(e) => setDateValue(e.target.value)}
              max={todayStr()}
              required
            />
          </div>

          {/* Weight — slider + numeric input */}
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <Label htmlFor="wlog-weight">Weight</Label>
              <span className="text-xs text-muted-foreground">
                {range.min}–{range.max} {unit}
              </span>
            </div>

            {/* Big value display */}
            <div className="flex items-center justify-center gap-2 py-2">
              <Input
                id="wlog-weight"
                type="number"
                step={range.step}
                min={range.min}
                max={range.max}
                value={displayVal}
                onChange={(e) => handleInputChange(e.target.value)}
                onBlur={() => {
                  if (isNaN(value)) setValue(defaultValue);
                }}
                className="w-28 text-center text-2xl font-bold h-12 tabular-nums"
                required
              />
              <span className="text-lg font-semibold text-muted-foreground">{unit}</span>
            </div>

            {/* Slider */}
            <Slider
              min={range.min}
              max={range.max}
              step={range.step}
              value={[isNaN(value) ? defaultValue : value]}
              onValueChange={([v]) => setValue(parseFloat(v.toFixed(1)))}
              className="py-1"
            />

            {/* Tick labels */}
            <div className="flex justify-between text-[10px] text-muted-foreground px-0.5">
              <span>{range.min}</span>
              <span>{Math.round((range.min + range.max) / 2)}</span>
              <span>{range.max}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={upsert.isPending || isNaN(value)}
            >
              {upsert.isPending ? "Saving…" : "Save"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

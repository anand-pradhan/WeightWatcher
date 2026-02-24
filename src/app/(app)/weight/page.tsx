"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RangeToggle } from "@/components/RangeToggle";
import { WeightLineChart } from "@/components/WeightLineChart";
import { WeightLogDialog } from "@/components/WeightLogDialog";
import { useWeightEntries } from "@/hooks/useWeight";
import { useSettings } from "@/hooks/useSettings";
import { formatWeight, displayWeightValue } from "@/utils/weight";
import { getRangeStart } from "@/utils/dates";
import type { RangeKey } from "@/types";
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";

const RANGES: RangeKey[] = ["1W", "1M", "3M", "1Y", "ALL"];

export default function WeightPage() {
  const [rangeKey, setRangeKey] = useState<RangeKey>("1M");
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: allEntries = [] } = useWeightEntries("ALL");
  const { data: settings } = useSettings();
  const unit = settings?.preferred_unit ?? "lb";

  const allStart =
    allEntries.length > 0 ? allEntries[0].date : undefined;
  const start = getRangeStart(rangeKey, allStart);
  const today = format(new Date(), "yyyy-MM-dd");
  const entries = allEntries.filter((e) => e.date >= start && e.date <= today);

  const weights = entries.map((e) => displayWeightValue(e.weight_kg, unit));
  const minWeight = weights.length > 0 ? Math.min(...weights) : null;
  const maxWeight = weights.length > 0 ? Math.max(...weights) : null;

  const minEntry = entries.find(
    (e) => displayWeightValue(e.weight_kg, unit) === minWeight
  );
  const maxEntry = entries.find(
    (e) => displayWeightValue(e.weight_kg, unit) === maxWeight
  );

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Weight Trend</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {entries.length} {entries.length === 1 ? "entry" : "entries"}
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)} className="gap-1.5">
          <Plus className="w-4 h-4" />
          Log Weight
        </Button>
      </div>

      <div className="space-y-4 animate-fade-in">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <CardTitle className="text-base">History</CardTitle>
              <RangeToggle
                ranges={RANGES}
                value={rangeKey}
                onChange={setRangeKey}
              />
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            {entries.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center gap-3">
                <p className="text-muted-foreground text-sm">
                  No weight entries yet in this range.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDialogOpen(true)}
                >
                  Log your first weight
                </Button>
              </div>
            ) : (
              <WeightLineChart
                entries={entries}
                unit={unit}
                rangeKey={rangeKey}
              />
            )}
          </CardContent>
        </Card>

        {entries.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            <Card>
              <CardContent className="pt-4 pb-4">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-1">
                  Lowest
                </p>
                <p className="text-xl font-bold">
                  {minWeight !== null ? `${minWeight} ${unit}` : "—"}
                </p>
                {minEntry && (
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {format(parseISO(minEntry.date), "MMM d, yyyy")}
                  </p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 pb-4">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-1">
                  Highest
                </p>
                <p className="text-xl font-bold">
                  {maxWeight !== null ? `${maxWeight} ${unit}` : "—"}
                </p>
                {maxEntry && (
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {format(parseISO(maxEntry.date), "MMM d, yyyy")}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Recent entries list */}
        {entries.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Recent Entries</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-0">
                {[...entries].reverse().slice(0, 10).map((e, i) => (
                  <div
                    key={e.id}
                    className={cn(
                      "flex items-center justify-between py-2.5",
                      i !== 0 && "border-t"
                    )}
                  >
                    <span className="text-sm text-muted-foreground">
                      {format(parseISO(e.date), "MMM d, yyyy")}
                    </span>
                    <span className="text-sm font-semibold">
                      {formatWeight(e.weight_kg, unit)}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <WeightLogDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  );
}

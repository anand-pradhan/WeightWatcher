"use client";
import { useState } from "react";
import { Plus, Pencil, Trash2, BookOpen } from "lucide-react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { RangeToggle } from "@/components/RangeToggle";
import { SegmentedToggle } from "@/components/SegmentedToggle";
import { FoodStackedBarChart } from "@/components/FoodStackedBarChart";
import { FoodEntryDialog } from "@/components/FoodEntryDialog";
import { MealDialog } from "@/components/MealDialog";
import { UtensilsCrossed } from "lucide-react";
import { ColorDot } from "@/components/ColorDot";
import { useFoodEntries, useFoodTotals, useDeleteFood, useFoodTrend } from "@/hooks/useFood";
import { useSettings } from "@/hooks/useSettings";
import { getColorLabel, COLOR_HEX } from "@/utils/colors";
import { calcDayRecommendation, calcRangeCompliance, RECOMMENDATIONS, getCalorieTargets } from "@/utils/recommendations";
import { todayStr } from "@/utils/dates";
import { cn } from "@/lib/utils";
import type { FoodColor, FoodEntry, RangeKey, TrendMetric } from "@/types";

const FOOD_COLORS: FoodColor[] = ["green", "yellow", "orange"];
const RANGES: RangeKey[] = ["1W", "1M", "3M", "ALL"];

export default function FoodPage() {
  const [selectedDate, setSelectedDate] = useState(todayStr());
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [mealDialogOpen, setMealDialogOpen] = useState(false);
  const [defaultColor, setDefaultColor] = useState<FoodColor>("green");
  const [editEntry, setEditEntry] = useState<FoodEntry | null>(null);

  const { data: settings } = useSettings();
  const displayOrangeAsRed = settings?.display_orange_as_red ?? true;

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Food</h1>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5"
            onClick={() => setMealDialogOpen(true)}
          >
            <UtensilsCrossed className="w-3.5 h-3.5" />
            Add Meal
          </Button>
          <Button
            size="sm"
            className="gap-1.5"
            onClick={() => setAddDialogOpen(true)}
          >
            <Plus className="w-3.5 h-3.5" />
            Add Food
          </Button>
        </div>
      </div>

      <Tabs defaultValue="today" className="animate-fade-in">
        <TabsList className="w-full mb-4">
          <TabsTrigger value="today" className="flex-1">Today</TabsTrigger>
          <TabsTrigger value="trends" className="flex-1">Trends</TabsTrigger>
        </TabsList>

        <TabsContent value="today">
          <TodayTab
            selectedDate={selectedDate}
            setSelectedDate={setSelectedDate}
            displayOrangeAsRed={displayOrangeAsRed}
            onAddWithColor={(c) => { setDefaultColor(c); setAddDialogOpen(true); }}
            onAddMeal={() => setMealDialogOpen(true)}
            onEdit={setEditEntry}
          />
        </TabsContent>

        <TabsContent value="trends">
          <TrendsTab settings={settings} />
        </TabsContent>
      </Tabs>

      <FoodEntryDialog
        open={addDialogOpen || editEntry !== null}
        onOpenChange={(o) => {
          if (!o) { setAddDialogOpen(false); setEditEntry(null); }
        }}
        defaultColor={defaultColor}
        defaultDate={selectedDate}
        editEntry={editEntry}
      />
      <MealDialog
        open={mealDialogOpen}
        onOpenChange={setMealDialogOpen}
        defaultDate={selectedDate}
      />
    </>
  );
}

// ─── Today Tab ────────────────────────────────────────────────────────────────

function TodayTab({
  selectedDate,
  setSelectedDate,
  displayOrangeAsRed,
  onAddWithColor,
  onAddMeal,
  onEdit,
}: {
  selectedDate: string;
  setSelectedDate: (d: string) => void;
  displayOrangeAsRed: boolean;
  onAddWithColor: (c: FoodColor) => void;
  onAddMeal: () => void;
  onEdit: (e: FoodEntry) => void;
}) {
  const { data: entries = [] } = useFoodEntries(selectedDate);
  const { data: totals } = useFoodTotals(selectedDate);
  const deleteFood = useDeleteFood();

  const grouped: Record<FoodColor, FoodEntry[]> = {
    green: entries.filter((e) => e.color === "green"),
    yellow: entries.filter((e) => e.color === "yellow"),
    orange: entries.filter((e) => e.color === "orange"),
  };

  return (
    <div className="space-y-4">
      {/* Date selector */}
      <div className="flex items-center gap-2">
        <Input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          max={todayStr()}
          className="flex-1"
        />
        {selectedDate !== todayStr() && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedDate(todayStr())}
          >
            Today
          </Button>
        )}
      </div>

      {/* Summary */}
      <Card>
        <CardContent className="pt-4 pb-4 space-y-3">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold">
              {totals?.totalCalories ?? 0}
            </span>
            <span className="text-sm text-muted-foreground">total calories</span>
            <span className="ml-auto text-sm text-muted-foreground">
              {totals?.totalPortions ?? 0} portions
            </span>
          </div>

          <Separator />

          <div className="grid grid-cols-3 gap-2">
            {FOOD_COLORS.map((c) => {
              const cal = totals?.caloriesByColor[c] ?? 0;
              const por = totals?.portionsByColor[c] ?? 0;
              return (
                <button
                  key={c}
                  onClick={() => onAddWithColor(c)}
                  className="flex flex-col items-center py-2 rounded-xl border-2 border-transparent hover:border-current transition-all gap-0.5"
                  style={{ color: c === "green" ? "#27ae60" : c === "yellow" ? "#d4ac0d" : "#d35400" }}
                >
                  <ColorDot color={c} size="md" />
                  <span className="text-xs font-medium mt-1">
                    {getColorLabel(c, displayOrangeAsRed)}
                  </span>
                  <span className="text-sm font-bold">{cal}</span>
                  <span className="text-xs text-muted-foreground">{por}p</span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Quick add buttons */}
      <div className="flex gap-2">
        {FOOD_COLORS.map((c) => (
          <button
            key={c}
            onClick={() => onAddWithColor(c)}
            className={cn(
              "flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-sm font-semibold transition-all active:scale-95 border",
            )}
            style={{
              backgroundColor: c === "green" ? "#2ECC7120" : c === "yellow" ? "#F1C40F20" : "#E67E2220",
              borderColor: c === "green" ? "#2ECC71" : c === "yellow" ? "#F1C40F" : "#E67E22",
              color: c === "green" ? "#27ae60" : c === "yellow" ? "#d4ac0d" : "#d35400",
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            {getColorLabel(c, displayOrangeAsRed)}
          </button>
        ))}
        <button
          onClick={onAddMeal}
          className="flex items-center justify-center gap-1 py-2 px-3 rounded-xl text-sm font-semibold border border-border bg-muted/60 text-muted-foreground hover:text-foreground transition-all active:scale-95"
          title="Add Meal"
        >
          <UtensilsCrossed className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Entries by color */}
      {entries.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground text-sm">
          No food logged for this day
        </div>
      ) : (
        FOOD_COLORS.filter((c) => grouped[c].length > 0).map((c) => (
          <Card key={c}>
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <ColorDot color={c} size="lg" />
                <CardTitle className="text-sm font-semibold">
                  {getColorLabel(c, displayOrangeAsRed)} Foods
                </CardTitle>
                <span className="ml-auto text-xs text-muted-foreground">
                  {totals?.caloriesByColor[c] ?? 0} cal ·{" "}
                  {totals?.portionsByColor[c] ?? 0} portions
                </span>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-0">
                {grouped[c].map((entry, i) => (
                  <div
                    key={entry.id}
                    className={cn(
                      "flex items-center justify-between py-2.5 gap-2",
                      i !== 0 && "border-t"
                    )}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {entry.description || "—"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {entry.calories} cal × {entry.portions}{" "}
                        {entry.portions === 1 ? "portion" : "portions"} ={" "}
                        <span className="font-medium text-foreground">
                          {entry.calories * entry.portions} cal
                        </span>
                      </p>
                    </div>
                    <div className="flex gap-1 flex-shrink-0">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="w-7 h-7"
                        onClick={() => onEdit(entry)}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="w-7 h-7 text-destructive hover:text-destructive"
                        onClick={() => deleteFood.mutate(entry.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}

// ─── Trends Tab ───────────────────────────────────────────────────────────────

function TrendsTab({ settings }: { settings: ReturnType<typeof useSettings>["data"] }) {
  const [rangeKey, setRangeKey] = useState<RangeKey>("1W");
  const [metric, setMetric] = useState<TrendMetric>("calories");
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const { data: trendData = [] } = useFoodTrend(rangeKey);

  const dayData = trendData.find((d) => d.date === selectedDay);
  const total = metric === "calories"
    ? trendData.reduce((s, d) => s + d.totalCalories, 0)
    : trendData.reduce((s, d) => s + d.totalPortions, 0);
  const activeDays = trendData.filter((d) =>
    metric === "calories" ? d.totalCalories > 0 : d.totalPortions > 0
  ).length;
  const avgPerDay = activeDays > 0 ? Math.round(total / activeDays) : 0;

  const colorTotals = {
    green: metric === "calories"
      ? trendData.reduce((s, d) => s + d.caloriesByColor.green, 0)
      : trendData.reduce((s, d) => s + d.portionsByColor.green, 0),
    yellow: metric === "calories"
      ? trendData.reduce((s, d) => s + d.caloriesByColor.yellow, 0)
      : trendData.reduce((s, d) => s + d.portionsByColor.yellow, 0),
    orange: metric === "calories"
      ? trendData.reduce((s, d) => s + d.caloriesByColor.orange, 0)
      : trendData.reduce((s, d) => s + d.portionsByColor.orange, 0),
  };

  const displayOrangeAsRed = settings?.display_orange_as_red ?? true;
  const dailyTarget = settings?.daily_calorie_target ?? 2000;
  const calorieTargets = getCalorieTargets(dailyTarget);
  const compliance = calcRangeCompliance(trendData, metric, dailyTarget);
  const unit = metric === "calories" ? "cal" : "portions";

  return (
    <div className="space-y-4">
      {/* Recommendation banner */}
      <div className="rounded-xl border bg-muted/50 p-3">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Daily Targets
          </p>
          {metric === "calories" && (
            <p className="text-xs text-muted-foreground">
              Based on {dailyTarget.toLocaleString()} cal/day
            </p>
          )}
        </div>
        <div className="flex gap-2">
          {FOOD_COLORS.map((c) => (
            <div
              key={c}
              className="flex-1 flex flex-col items-center gap-0.5 py-1.5 rounded-lg"
              style={{ backgroundColor: COLOR_HEX[c] + "18" }}
            >
              <ColorDot color={c} size="sm" />
              <span className="text-xs font-bold" style={{
                color: c === "green" ? "#27ae60" : c === "yellow" ? "#d4ac0d" : "#d35400"
              }}>
                {metric === "calories"
                  ? `${calorieTargets[c]} cal`
                  : `${Math.round(RECOMMENDATIONS[c] * 100)}%`}
              </span>
              <span className="text-[10px] text-muted-foreground">
                {getColorLabel(c, displayOrangeAsRed)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <RangeToggle ranges={RANGES} value={rangeKey} onChange={setRangeKey} />
        <SegmentedToggle
          options={[
            { value: "calories" as TrendMetric, label: "Calories" },
            { value: "portions" as TrendMetric, label: "Portions" },
          ]}
          value={metric}
          onChange={setMetric}
        />
      </div>

      {/* Chart */}
      <Card>
        <CardContent className="pt-4 pb-3">
          <FoodStackedBarChart
            data={trendData}
            metric={metric}
            rangeKey={rangeKey}
            settings={settings}
            selectedDay={selectedDay}
            onSelectDay={setSelectedDay}
          />
        </CardContent>
      </Card>

      {/* Selected day detail */}
      {dayData && selectedDay && (() => {
        const rec = calcDayRecommendation(dayData, metric, dailyTarget);
        const dayTotal = metric === "calories" ? dayData.totalCalories : dayData.totalPortions;
        return (
          <Card className={cn(
            "border-2",
            rec.isCompliant ? "border-[#2ECC71]/40" : "border-[#E67E22]/40"
          )}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">
                  {format(parseISO(selectedDay), "EEEE, MMM d")}
                </CardTitle>
                <span className={cn(
                  "text-xs font-semibold px-2 py-0.5 rounded-full",
                  rec.isCompliant
                    ? "bg-[#2ECC71]/15 text-[#27ae60]"
                    : "bg-[#E67E22]/15 text-[#d35400]"
                )}>
                  {rec.isCompliant ? "✓ On target" : "⚠ Excess"}
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-0">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total</span>
                <span className="font-semibold">{dayTotal} {unit}</span>
              </div>
              {FOOD_COLORS.map((c) => {
                const colorRec = rec[c];
                const isExcess = colorRec.isExcess;

                // For calories: show absolute progress; for portions: show % of day
                const fillPct = metric === "calories"
                  ? Math.min(colorRec.actualFraction * 100, 140)
                  : Math.min(colorRec.actualPct * 100, 100);

                const targetLabel = metric === "calories"
                  ? `${calorieTargets[c]} cal`
                  : `${Math.round(colorRec.recommendedPct * 100)}%`;

                const actualLabel = metric === "calories"
                  ? `${Math.round(colorRec.actual)} cal`
                  : `${Math.round(colorRec.actualPct * 100)}%`;

                return (
                  <div key={c} className="space-y-1">
                    <div className="flex items-center gap-2 text-sm">
                      <ColorDot color={c} size="sm" />
                      <span className="text-muted-foreground w-14">
                        {getColorLabel(c, displayOrangeAsRed)}
                      </span>
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(fillPct, 100)}%`,
                            backgroundColor: isExcess
                              ? (c === "yellow" ? "#c8860a" : "#c0392b")
                              : COLOR_HEX[c],
                          }}
                        />
                      </div>
                      <span className={cn(
                        "font-medium text-xs w-24 text-right tabular-nums",
                        isExcess ? "text-[#d35400]" : ""
                      )}>
                        {actualLabel}
                        <span className="text-muted-foreground font-normal"> / {targetLabel}</span>
                      </span>
                    </div>
                    {isExcess && (
                      <p className="text-xs pl-6 font-medium" style={{ color: c === "yellow" ? "#c8860a" : "#c0392b" }}>
                        ↑ +{Math.round(colorRec.excessAmount)} {unit} over target
                      </p>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        );
      })()}

      {/* Period Summary with compliance */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Period Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 pt-0">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs text-muted-foreground">Avg / active day</p>
              <p className="text-lg font-bold">
                {avgPerDay}
                <span className="text-xs font-normal text-muted-foreground ml-1">{unit}</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">On-target days</p>
              <p className={cn(
                "text-lg font-bold",
                compliance.compliancePct >= 70 ? "text-[#27ae60]" : "text-[#d35400]"
              )}>
                {compliance.compliantDays}
                <span className="text-xs font-normal text-muted-foreground ml-1">
                  / {compliance.totalActiveDays}
                </span>
              </p>
            </div>
          </div>

          <Separator />

          {/* Color split vs target */}
          <div className="space-y-2.5">
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
              {metric === "calories"
                ? `Avg per day vs ${dailyTarget.toLocaleString()} cal target`
                : "Actual split vs target"}
            </p>
            {FOOD_COLORS.map((c) => {
              const val = colorTotals[c];
              const target = metric === "calories"
                ? calorieTargets[c]
                : (colorTotals.green + colorTotals.yellow + colorTotals.orange) * RECOMMENDATIONS[c];

              // For calories: avg per active day vs per-color target
              const avgVal = activeDays > 0 ? val / activeDays : 0;
              const fillPct = target > 0 ? Math.min((avgVal / target) * 100, 140) : 0;
              const isExcess = c !== "green" && avgVal > target && activeDays > 0;
              const isDeficient = c === "green" && avgVal < target && activeDays > 0;

              const displayVal = metric === "calories"
                ? `${Math.round(avgVal)} cal`
                : (() => {
                    const t = colorTotals.green + colorTotals.yellow + colorTotals.orange;
                    return `${t > 0 ? Math.round((val / t) * 100) : 0}%`;
                  })();
              const displayTarget = metric === "calories"
                ? `${target} cal`
                : `${Math.round(RECOMMENDATIONS[c] * 100)}%`;

              return (
                <div key={c} className="space-y-1">
                  <div className="flex items-center gap-2 text-sm">
                    <ColorDot color={c} size="sm" />
                    <span className="text-muted-foreground w-14">
                      {getColorLabel(c, displayOrangeAsRed)}
                    </span>
                    <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(fillPct, 100)}%`,
                          backgroundColor: isExcess
                            ? (c === "yellow" ? "#c8860a" : "#c0392b")
                            : COLOR_HEX[c],
                        }}
                      />
                    </div>
                    <span className={cn(
                      "text-xs font-semibold w-24 text-right tabular-nums",
                      isExcess ? "text-[#d35400]" : isDeficient ? "text-[#d35400]" : ""
                    )}>
                      {displayVal}
                      <span className="font-normal text-muted-foreground"> / {displayTarget}</span>
                    </span>
                  </div>
                  <div className="pl-6 flex items-center justify-between">
                    <span className="text-[10px] text-muted-foreground">
                      {metric === "calories" ? "avg/day" : `target: ${displayTarget}`}
                    </span>
                    {isExcess && (
                      <span className="text-[10px] font-medium text-[#d35400]">
                        ⚠ +{Math.round(avgVal - target)} {metric === "calories" ? "cal" : "%"} over
                      </span>
                    )}
                    {isDeficient && (
                      <span className="text-[10px] font-medium text-[#27ae60]">
                        ↓ {Math.round(target - avgVal)} {metric === "calories" ? "cal" : "%"} to go
                      </span>
                    )}
                    {!isExcess && !isDeficient && avgVal > 0 && (
                      <span className="text-[10px] font-medium text-[#27ae60]">✓</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

"use client";
import { useState } from "react";
import { format } from "date-fns";
import { Scale, Utensils, TrendingUp, TrendingDown, Zap, Plus, Settings, AlertTriangle, UtensilsCrossed } from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { WeightLogDialog } from "@/components/WeightLogDialog";
import { FoodEntryDialog } from "@/components/FoodEntryDialog";
import { MealDialog } from "@/components/MealDialog";
import { ColorDot } from "@/components/ColorDot";
import { useTodayWeight, useStreak, useWeeklyChange } from "@/hooks/useWeight";
import { useTodayFoodTotals } from "@/hooks/useFood";
import { useSettings, useUpdateSettings } from "@/hooks/useSettings";
import { useQueryClient } from "@tanstack/react-query";
import { formatWeight } from "@/utils/weight";
import { getColorLabel, COLOR_HEX } from "@/utils/colors";
import { RECOMMENDATIONS, getCalorieTargets } from "@/utils/recommendations";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { FoodColor } from "@/types";

const FOOD_COLORS: FoodColor[] = ["green", "yellow", "orange"];

const EXCESS_HEX = { yellow: "#c8860a", orange: "#c0392b" };

export default function HomePage() {
  const [weightDialogOpen, setWeightDialogOpen] = useState(false);
  const [foodDialogOpen, setFoodDialogOpen] = useState(false);
  const [mealDialogOpen, setMealDialogOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const { data: todayWeight } = useTodayWeight();
  const { data: streak = 0 } = useStreak();
  const { data: weeklyChange } = useWeeklyChange();
  const { data: foodTotals } = useTodayFoodTotals();
  const { data: settings } = useSettings();
  const updateSettings = useUpdateSettings();
  const qc = useQueryClient();

  const unit = settings?.preferred_unit ?? "lb";
  const displayOrangeAsRed = settings?.display_orange_as_red ?? true;
  const dailyTarget = settings?.daily_calorie_target ?? 2000;
  const calorieTargets = getCalorieTargets(dailyTarget);
  const today = new Date();
  const totalCal = foodTotals?.totalCalories ?? 0;

  // Local state for the calorie target input in settings dialog
  const [calorieInputVal, setCalorieInputVal] = useState(String(dailyTarget));

  async function handleReset() {
    setResetting(true);
    try {
      await fetch("/api/reset", { method: "DELETE" });
      await qc.invalidateQueries();
    } finally {
      setResetting(false);
      setConfirmResetOpen(false);
      setSettingsOpen(false);
    }
  }

  return (
    <>
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            {format(today, "EEEE")}
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {format(today, "MMMM d")}
          </h1>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="mt-1 text-muted-foreground hover:text-foreground"
          onClick={() => setSettingsOpen(true)}
          aria-label="Settings"
        >
          <Settings className="w-5 h-5" />
        </Button>
      </div>

      {/* ─── Settings Dialog ─────────────────────────────────── */}
      <Dialog
        open={settingsOpen}
        onOpenChange={(o) => {
          setSettingsOpen(o);
          // Sync local input whenever dialog opens
          if (o) setCalorieInputVal(String(dailyTarget));
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Settings</DialogTitle>
          </DialogHeader>

          <div className="space-y-5 pt-1">
            {/* Weight unit */}
            <div className="space-y-2">
              <p className="text-sm font-medium">Weight unit</p>
              <div className="flex gap-2">
                {(["lb", "kg"] as const).map((u) => (
                  <Button
                    key={u}
                    variant={unit === u ? "default" : "outline"}
                    size="sm"
                    className="flex-1"
                    onClick={() => updateSettings.mutate({ preferred_unit: u })}
                  >
                    {u}
                  </Button>
                ))}
              </div>
            </div>

            {/* Orange / Red label */}
            <div className="space-y-2">
              <p className="text-sm font-medium">Label for orange/red foods</p>
              <div className="flex gap-2">
                {(["Red", "Orange"] as const).map((label) => {
                  const val = label === "Red";
                  return (
                    <Button
                      key={label}
                      variant={displayOrangeAsRed === val ? "default" : "outline"}
                      size="sm"
                      className="flex-1"
                      onClick={() => updateSettings.mutate({ display_orange_as_red: val })}
                    >
                      {label}
                    </Button>
                  );
                })}
              </div>
            </div>

            <Separator />

            {/* Daily calorie target */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Daily calorie target</Label>
              <p className="text-xs text-muted-foreground -mt-1">
                Used to calculate your Green / Yellow / {displayOrangeAsRed ? "Red" : "Orange"} food targets.
              </p>
              <div className="flex gap-2 items-center">
                <Input
                  type="number"
                  min={500}
                  max={10000}
                  step={50}
                  value={calorieInputVal}
                  onChange={(e) => setCalorieInputVal(e.target.value)}
                  onBlur={() => {
                    const n = Math.round(Number(calorieInputVal));
                    if (!isNaN(n) && n >= 500 && n <= 10000) {
                      updateSettings.mutate({ daily_calorie_target: n });
                    } else {
                      setCalorieInputVal(String(dailyTarget));
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                  }}
                  className="flex-1 tabular-nums"
                />
                <span className="text-sm text-muted-foreground flex-shrink-0">cal / day</span>
              </div>
              {/* Live breakdown */}
              {(() => {
                const n = Math.round(Number(calorieInputVal));
                const t = !isNaN(n) && n >= 500 ? getCalorieTargets(n) : null;
                return t ? (
                  <div className="flex gap-3 text-[11px] text-muted-foreground">
                    <span className="text-[#27ae60] font-medium">Green {t.green} cal</span>
                    <span className="text-[#d4ac0d] font-medium">Yellow {t.yellow} cal</span>
                    <span className="font-medium" style={{ color: displayOrangeAsRed ? "#c0392b" : "#d35400" }}>
                      {displayOrangeAsRed ? "Red" : "Orange"} {t.orange} cal
                    </span>
                  </div>
                ) : null;
              })()}
            </div>

            <Separator />

            {/* Reset data */}
            <div className="space-y-2">
              <p className="text-sm font-medium">Data</p>
              <p className="text-xs text-muted-foreground">
                All data is stored in a local SQLite file (<code>data/weighttracker.db</code>).
              </p>
              <Button
                variant="destructive"
                size="sm"
                className="w-full"
                onClick={() => setConfirmResetOpen(true)}
              >
                Reset all data
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ─── Confirm Reset Dialog ────────────────────────────── */}
      <Dialog open={confirmResetOpen} onOpenChange={setConfirmResetOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-5 h-5" />
              Reset all data?
            </DialogTitle>
            <DialogDescription>
              This will permanently delete all weight entries, food logs, and settings.
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 pt-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setConfirmResetOpen(false)}
              disabled={resetting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              onClick={handleReset}
              disabled={resetting}
            >
              {resetting ? "Resetting…" : "Yes, reset"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="space-y-4 animate-fade-in">

        {/* Weight Card */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-primary/10">
                  <Scale className="w-4 h-4 text-primary" />
                </div>
                <CardTitle className="text-base">Today&apos;s Weight</CardTitle>
              </div>
              <Button
                size="sm"
                variant={todayWeight ? "outline" : "default"}
                onClick={() => setWeightDialogOpen(true)}
                className="gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                {todayWeight ? "Edit" : "Log"}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {todayWeight ? (
              <p className="text-4xl font-bold tracking-tight text-foreground">
                {formatWeight(todayWeight.weight_kg, unit)}
              </p>
            ) : (
              <p className="text-muted-foreground text-sm">Not logged yet</p>
            )}
          </CardContent>
        </Card>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-3">
          <Card>
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center gap-2 mb-1">
                <Zap className="w-4 h-4 text-muted-foreground" />
                <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                  Streak
                </span>
              </div>
              <p className="text-2xl font-bold">
                {streak}
                <span className="text-sm font-normal text-muted-foreground ml-1">
                  {streak === 1 ? "day" : "days"}
                </span>
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center gap-2 mb-1">
                {weeklyChange != null && weeklyChange < 0 ? (
                  <TrendingDown className="w-4 h-4 text-[#2ECC71]" />
                ) : (
                  <TrendingUp className="w-4 h-4 text-[#E67E22]" />
                )}
                <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                  7-day change
                </span>
              </div>
              {weeklyChange != null ? (
                <p
                  className={cn(
                    "text-2xl font-bold",
                    weeklyChange < 0
                      ? "text-[#27ae60]"
                      : weeklyChange > 0
                      ? "text-[#d35400]"
                      : ""
                  )}
                >
                  {weeklyChange > 0 ? "+" : ""}
                  {formatWeight(weeklyChange, unit)}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">Not enough data</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Food Summary with Recommendations */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-[#E67E22]/10">
                  <Utensils className="w-4 h-4 text-[#E67E22]" />
                </div>
                <CardTitle className="text-base">Food Today</CardTitle>
              </div>
              <div className="flex gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setMealDialogOpen(true)}
                  className="gap-1.5"
                >
                  <UtensilsCrossed className="w-3.5 h-3.5" />
                  Meal
                </Button>
                <Button
                  size="sm"
                  onClick={() => setFoodDialogOpen(true)}
                  className="gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Food
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">

            {/* Total calories vs daily target */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold text-foreground">{totalCal}</span>
                  <span className="text-sm text-muted-foreground">
                    / {dailyTarget.toLocaleString()} cal
                  </span>
                </div>
                <span className={cn(
                  "text-sm font-semibold",
                  totalCal > dailyTarget ? "text-[#d35400]" : "text-muted-foreground"
                )}>
                  {totalCal > dailyTarget
                    ? `+${totalCal - dailyTarget} over`
                    : `${dailyTarget - totalCal} remaining`}
                </span>
              </div>

              {/* Overall daily budget bar */}
              <div className="relative h-2 bg-muted rounded-full overflow-hidden">
                {(() => {
                  let offset = 0;
                  return FOOD_COLORS.map((c) => {
                    const cal = foodTotals?.caloriesByColor[c] ?? 0;
                    const widthPct = Math.min((cal / dailyTarget) * 100, 100 - offset);
                    const left = offset;
                    offset += widthPct;
                    return (
                      <div
                        key={c}
                        className="absolute inset-y-0 transition-all duration-500"
                        style={{ left: `${left}%`, width: `${widthPct}%`, backgroundColor: COLOR_HEX[c] }}
                      />
                    );
                  });
                })()}
              </div>
            </div>

            <Separator />

            {/* Per-color rows — absolute calorie targets */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Daily targets ({dailyTarget.toLocaleString()} cal)
                </p>
                <p className="text-xs text-muted-foreground">eaten / target</p>
              </div>

              {FOOD_COLORS.map((c) => {
                const cal = foodTotals?.caloriesByColor[c] ?? 0;
                const por = foodTotals?.portionsByColor[c] ?? 0;
                const target = calorieTargets[c];
                const fillPct = Math.min((cal / target) * 100, 140);
                const isExcess = c !== "green" && cal > target;
                const isLow   = c === "green" && cal < target && totalCal > 0;

                const barColor = isExcess
                  ? (EXCESS_HEX[c as "yellow" | "orange"] ?? "#c0392b")
                  : COLOR_HEX[c];

                return (
                  <div key={c} className="space-y-1">
                    <div className="flex items-center gap-2">
                      <ColorDot color={c} size="md" />
                      <span className="text-sm text-muted-foreground w-14 flex-shrink-0">
                        {getColorLabel(c, displayOrangeAsRed)}
                      </span>

                      {/* Progress bar — 100% = target calories */}
                      <div className="flex-1 relative h-2.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className="absolute inset-y-0 left-0 rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.min(fillPct, 100)}%`,
                            backgroundColor: barColor,
                          }}
                        />
                        {/* Overflow marker when excess */}
                        {isExcess && (
                          <div
                            className="absolute inset-y-0 right-0 rounded-r-full"
                            style={{
                              width: `${Math.min(fillPct - 100, 40)}%`,
                              backgroundColor: barColor,
                              opacity: 0.5,
                            }}
                          />
                        )}
                      </div>

                      {/* Cal count */}
                      <div className="text-right flex-shrink-0 w-[88px]">
                        <span className={cn(
                          "text-xs font-semibold tabular-nums",
                          isExcess ? "text-[#d35400]" : "text-foreground"
                        )}>
                          {cal}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {" "}/ {target}
                        </span>
                      </div>
                    </div>

                    {/* Callout line */}
                    <div className="pl-6 flex items-center justify-between">
                      <span className="text-[11px] text-muted-foreground">
                        {Math.round(RECOMMENDATIONS[c] * 100)}% of {dailyTarget.toLocaleString()} cal
                        {por > 0 && ` · ${por} ${por === 1 ? "portion" : "portions"}`}
                      </span>
                      {isExcess && (
                        <span className="text-[11px] font-semibold" style={{ color: EXCESS_HEX[c as "yellow" | "orange"] }}>
                          ↑ +{cal - target} cal over
                        </span>
                      )}
                      {isLow && (
                        <span className="text-[11px] font-semibold text-[#27ae60]">
                          {target - cal} cal to go
                        </span>
                      )}
                      {!isExcess && !isLow && cal > 0 && (
                        <span className="text-[11px] font-semibold text-[#27ae60]">✓</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Target legend */}
            <div className="flex items-center justify-center gap-3 pt-0.5">
              {FOOD_COLORS.map((c) => (
                <span key={c} className="flex items-center gap-1 text-[10px] text-muted-foreground">
                  <ColorDot color={c} size="sm" />
                  {getColorLabel(c, displayOrangeAsRed)} {calorieTargets[c]} cal
                </span>
              ))}
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <Link href="/food" className="text-xs text-primary font-medium hover:underline">
                View full food log →
              </Link>
              <Link href="/food" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
                Trends →
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Weight trend link */}
        <Card className="border-dashed">
          <CardContent className="py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                View weight trend
              </span>
            </div>
            <Link href="/weight">
              <Button variant="ghost" size="sm">
                Open →
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <WeightLogDialog
        open={weightDialogOpen}
        onOpenChange={setWeightDialogOpen}
        existingWeight={todayWeight?.weight_kg}
      />
      <FoodEntryDialog
        open={foodDialogOpen}
        onOpenChange={setFoodDialogOpen}
      />
      <MealDialog
        open={mealDialogOpen}
        onOpenChange={setMealDialogOpen}
      />
    </>
  );
}

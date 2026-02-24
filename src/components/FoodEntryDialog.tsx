"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useAddFood, useUpdateFood } from "@/hooks/useFood";
import { useSettings } from "@/hooks/useSettings";
import { useCreateCustomFood } from "@/hooks/useCustomFoods";
import { useUnifiedSearch } from "@/hooks/useUnifiedSearch";
import { getColorLabel, COLOR_HEX } from "@/utils/colors";
import { ColorDot } from "@/components/ColorDot";
import { todayStr } from "@/utils/dates";
import { detectFoodColor } from "@/utils/foodColorDetection";
import type { FoodColor, FoodEntry, PortionOption } from "@/types";
import { cn } from "@/lib/utils";
import { Sparkles, Star, UtensilsCrossed } from "lucide-react";

interface FoodEntryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultColor?: FoodColor;
  defaultDate?: string;
  editEntry?: FoodEntry | null;
}

const COLORS: FoodColor[] = ["green", "yellow", "orange"];

export function FoodEntryDialog({
  open,
  onOpenChange,
  defaultColor = "green",
  defaultDate = todayStr(),
  editEntry,
}: FoodEntryDialogProps) {
  const { data: settings } = useSettings();
  const displayOrangeAsRed = settings?.display_orange_as_red ?? true;

  const addFood = useAddFood();
  const updateFood = useUpdateFood();
  const createCustomFood = useCreateCustomFood();

  const [date, setDate]               = useState(defaultDate);
  const [color, setColor]             = useState<FoodColor>(defaultColor);
  const [calories, setCalories]       = useState("");
  const [portions, setPortions]       = useState("1");
  const [description, setDescription] = useState("");

  // Autocomplete
  const [searchQuery, setSearchQuery]         = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [highlightedIdx, setHighlightedIdx]   = useState(-1);
  const inputRef    = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Which entry in the DB was selected (to show portion chips)
  const [selectedPortions, setSelectedPortions] = useState<PortionOption[]>([]);
  const [fromInventory, setFromInventory]       = useState(false); // was selected from built-in or custom

  // Color auto-detection state
  const [autoDetected, setAutoDetected]   = useState(false);
  const [detectedColor, setDetectedColor] = useState<FoodColor | null>(null);
  const manuallySet = useRef(false);

  // "Save to My Foods" feature
  const [saveToInventory, setSaveToInventory]         = useState(false);
  const [inventoryPortionLabel, setInventoryPortionLabel] = useState("");

  // Unified search results
  const suggestions = useUnifiedSearch(searchQuery, 10);

  // ── Reset on open ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (open) {
      manuallySet.current = false;
      setSearchQuery("");
      setShowSuggestions(false);
      setHighlightedIdx(-1);
      setSelectedPortions([]);
      setFromInventory(false);
      setSaveToInventory(false);
      setInventoryPortionLabel("");
      if (editEntry) {
        setDate(editEntry.date);
        setColor(editEntry.color);
        setCalories(String(editEntry.calories));
        setPortions(String(editEntry.portions));
        setDescription(editEntry.description ?? "");
        setAutoDetected(false);
        setDetectedColor(null);
      } else {
        setDate(defaultDate);
        setColor(defaultColor);
        setCalories("");
        setPortions("1");
        setDescription("");
        setAutoDetected(false);
        setDetectedColor(null);
      }
    }
  }, [open, editEntry, defaultDate, defaultColor]);

  // ── Handle description typing ──────────────────────────────────────────────
  const handleDescriptionChange = useCallback((val: string) => {
    setDescription(val);
    setSearchQuery(val);
    setSelectedPortions([]);
    setFromInventory(false);
    setHighlightedIdx(-1);
    setShowSuggestions(val.trim().length >= 1);
  }, []);

  // ── Select a suggestion from the dropdown ─────────────────────────────────
  function selectSuggestion(result: ReturnType<typeof useUnifiedSearch>[0]) {
    setShowSuggestions(false);
    setHighlightedIdx(-1);

    if (result.type === "meal") {
      // Meal selection is handled by MealDialog; skip
      return;
    }

    const entry = result.entry;
    setDescription(entry.name);
    setSearchQuery(entry.name);
    setFromInventory(true);
    setSaveToInventory(false); // already in inventory

    const portions = entry.portions;
    setSelectedPortions(portions);

    if (!manuallySet.current) {
      setColor(entry.color as FoodColor);
      setAutoDetected(true);
      setDetectedColor(entry.color as FoodColor);
    }

    const def = (entry as { default_portion?: string }).default_portion;
    const defaultPortion = def
      ? portions.find((p) => p.label === def)
      : portions[0];
    if (defaultPortion) setCalories(String(defaultPortion.calories));
  }

  // ── Color auto-detection fallback ─────────────────────────────────────────
  useEffect(() => {
    if (fromInventory) return;

    if (!description || description.trim().length < 2) {
      setDetectedColor(null);
      setAutoDetected(false);
      return;
    }

    const result = detectFoodColor(description);
    if (result) {
      setDetectedColor(result.color);
      if (!manuallySet.current) {
        setColor(result.color);
        setAutoDetected(true);
      }
    } else {
      setDetectedColor(null);
      if (!manuallySet.current) setAutoDetected(false);
    }
  }, [description, fromInventory]);

  // ── Keyboard nav ──────────────────────────────────────────────────────────
  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showSuggestions || suggestions.length === 0) return;
    if (e.key === "ArrowDown")  { e.preventDefault(); setHighlightedIdx((i) => Math.min(i + 1, suggestions.length - 1)); }
    else if (e.key === "ArrowUp")  { e.preventDefault(); setHighlightedIdx((i) => Math.max(i - 1, 0)); }
    else if (e.key === "Enter" && highlightedIdx >= 0) { e.preventDefault(); selectSuggestion(suggestions[highlightedIdx]); }
    else if (e.key === "Escape") setShowSuggestions(false);
  }

  // ── Click outside ─────────────────────────────────────────────────────────
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (
        dropdownRef.current && !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current   && !inputRef.current.contains(e.target as Node)
      ) setShowSuggestions(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  function handleColorChange(c: FoodColor) {
    setColor(c);
    manuallySet.current = true;
    setAutoDetected(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cal = parseInt(calories);
    const por = parseInt(portions);
    if (isNaN(cal) || cal < 0) return;
    if (isNaN(por) || por < 1) return;

    if (editEntry) {
      await updateFood.mutateAsync({
        id: editEntry.id,
        data: { date, color, calories: cal, portions: por, description },
      });
    } else {
      await addFood.mutateAsync({ date, color, calories: cal, portions: por, description });

      // Save to custom inventory if requested (and not already there)
      if (saveToInventory && description.trim() && !fromInventory) {
        const portionLabel = inventoryPortionLabel.trim() || "1 serving";
        await createCustomFood.mutateAsync({
          name: description.trim(),
          color,
          portions: [{ label: portionLabel, calories: cal }],
          default_portion: portionLabel,
        }).catch(() => {}); // don't fail the whole submit if this errors
      }
    }

    onOpenChange(false);
  }

  const isPending = addFood.isPending || updateFood.isPending;
  const totalCal  = (parseInt(calories) || 0) * (parseInt(portions) || 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editEntry ? "Edit Food Entry" : "Add Food Entry"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          {/* Date */}
          <div className="space-y-1.5">
            <Label htmlFor="fe-date">Date</Label>
            <Input
              id="fe-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              max={todayStr()}
              required
            />
          </div>

          {/* ── Food search with autocomplete ─────────────────────────────── */}
          <div className="space-y-1.5">
            <Label htmlFor="fe-desc">
              Food
              <span className="ml-1.5 text-xs text-muted-foreground font-normal">
                (search or type anything)
              </span>
            </Label>

            <div className="relative">
              <div className="relative">
                <Input
                  id="fe-desc"
                  ref={inputRef}
                  type="text"
                  placeholder="e.g. Chicken breast, Apple, My smoothie…"
                  value={description}
                  onChange={(e) => handleDescriptionChange(e.target.value)}
                  onKeyDown={handleKeyDown}
                  onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                  maxLength={120}
                  autoFocus={!editEntry}
                  autoComplete="off"
                  className="pr-8"
                />
                {autoDetected && detectedColor && (
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                    <Sparkles className="w-4 h-4" style={{ color: COLOR_HEX[detectedColor] }} />
                  </span>
                )}
              </div>

              {/* Dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <div
                  ref={dropdownRef}
                  className="absolute z-50 top-full left-0 right-0 mt-1 rounded-xl border bg-popover shadow-lg overflow-hidden"
                >
                  {suggestions.map((result, idx) => {
                    const isMeal = result.type === "meal";
                    const isCustom = result.type === "custom";
                    const name = result.entry.name;
                    const firstPortion = result.type !== "meal"
                      ? result.entry.portions[0]
                      : null;

                    return (
                      <button
                        key={`${result.type}-${'id' in result.entry ? result.entry.id : result.entry.name}`}
                        type="button"
                        onMouseDown={(e) => { e.preventDefault(); selectSuggestion(result); }}
                        className={cn(
                          "w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-left transition-colors",
                          idx === highlightedIdx ? "bg-accent text-accent-foreground" : "hover:bg-accent/50"
                        )}
                      >
                        {isMeal ? (
                          <UtensilsCrossed className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                        ) : isCustom ? (
                          <Star className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                        ) : (
                          <ColorDot color={(result.entry as { color: FoodColor }).color} size="sm" />
                        )}
                        <span className="flex-1 font-medium">{name}</span>
                        {isMeal ? (
                          <span className="text-xs text-muted-foreground">
                            {(result.entry as { items: unknown[] }).items.length} items
                          </span>
                        ) : firstPortion ? (
                          <span className="text-xs text-muted-foreground">
                            {firstPortion.calories} cal / {firstPortion.label}
                          </span>
                        ) : null}
                        {isCustom && (
                          <span className="text-[10px] bg-amber-100 text-amber-700 rounded px-1 dark:bg-amber-900/30 dark:text-amber-400">
                            My foods
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Auto-detect badge */}
            {detectedColor && (
              <div
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all",
                  autoDetected ? "opacity-100" : "opacity-60"
                )}
                style={{
                  backgroundColor: COLOR_HEX[detectedColor] + "18",
                  borderColor: COLOR_HEX[detectedColor] + "50",
                  color: detectedColor === "green" ? "#27ae60" : detectedColor === "yellow" ? "#d4ac0d" : "#d35400",
                }}
              >
                <Sparkles className="w-3 h-3" />
                <span>
                  Auto-detected: <strong>{getColorLabel(detectedColor, displayOrangeAsRed)} food</strong>
                </span>
                {!autoDetected && (
                  <span className="ml-auto text-muted-foreground font-normal">(overridden)</span>
                )}
              </div>
            )}
          </div>

          {/* ── Standard serving sizes (from inventory) ───────────────────── */}
          {selectedPortions.length > 0 && (
            <div className="space-y-1.5">
              <Label className="text-xs">
                Standard servings
                <span className="ml-1.5 font-normal text-muted-foreground">tap to fill calories</span>
              </Label>
              <div className="flex flex-wrap gap-1.5">
                {selectedPortions.map((portion) => {
                  const isSelected = calories === String(portion.calories);
                  return (
                    <button
                      key={portion.label}
                      type="button"
                      onClick={() => setCalories(String(portion.calories))}
                      className={cn(
                        "px-2.5 py-1 rounded-lg text-xs font-medium border transition-all",
                        isSelected
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-background hover:bg-muted text-foreground"
                      )}
                    >
                      {portion.label}
                      <span className="ml-1 text-muted-foreground">· {portion.calories} cal</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Color selector ────────────────────────────────────────────── */}
          <div className="space-y-2">
            <Label>
              Color Category
              {autoDetected && (
                <span className="ml-2 text-[10px] font-normal text-muted-foreground uppercase tracking-wide">
                  auto-selected
                </span>
              )}
            </Label>
            <div className="flex gap-2">
              {COLORS.map((c) => {
                const isActive   = color === c;
                const isDetected = detectedColor === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => handleColorChange(c)}
                    className={cn(
                      "flex-1 flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl border-2 text-xs font-medium transition-all relative",
                      isActive ? "border-current shadow-sm" : "border-transparent bg-muted hover:bg-muted/70"
                    )}
                    style={isActive ? {
                      borderColor: COLOR_HEX[c],
                      color: c === "green" ? "#27ae60" : c === "yellow" ? "#d4ac0d" : "#d35400",
                      backgroundColor: COLOR_HEX[c] + "12",
                    } : {}}
                  >
                    <ColorDot color={c} size="md" />
                    <span>{getColorLabel(c, displayOrangeAsRed)}</span>
                    {isDetected && !isActive && (
                      <span
                        className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full flex items-center justify-center text-white text-[8px] font-bold"
                        style={{ backgroundColor: COLOR_HEX[c] }}
                        title="Auto-detected"
                      >✦</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <Separator />

          {/* ── Calories & servings ───────────────────────────────────────── */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="fe-cal">
                Calories
                <span className="ml-1 text-xs text-muted-foreground font-normal">per serving</span>
              </Label>
              <Input
                id="fe-cal"
                type="number"
                min="0"
                max="9999"
                placeholder="e.g. 200"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fe-portions">Servings</Label>
              <Input
                id="fe-portions"
                type="number"
                min="1"
                max="99"
                placeholder="1"
                value={portions}
                onChange={(e) => setPortions(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Quick serving count buttons */}
          <div className="flex gap-1.5">
            {[1, 2, 3, 4].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setPortions(String(n))}
                className={cn(
                  "flex-1 py-1 rounded-lg text-xs font-semibold border transition-all",
                  portions === String(n)
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-background hover:bg-muted text-muted-foreground"
                )}
              >
                ×{n}
              </button>
            ))}
          </div>

          {/* Total calories */}
          {totalCal > 0 && (
            <div className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-2">
              <span className="text-xs text-muted-foreground">Total calories</span>
              <span className="text-sm font-bold tabular-nums">{totalCal} cal</span>
            </div>
          )}

          {/* ── Save to My Foods (only when not already in inventory + not editing) */}
          {!editEntry && !fromInventory && description.trim().length >= 2 && (
            <>
              <Separator />
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setSaveToInventory((v) => !v)}
                  className="flex items-center gap-2 text-sm w-full group"
                >
                  <div className={cn(
                    "w-4 h-4 rounded border-2 flex items-center justify-center transition-all flex-shrink-0",
                    saveToInventory
                      ? "bg-primary border-primary"
                      : "border-muted-foreground group-hover:border-primary"
                  )}>
                    {saveToInventory && <span className="text-primary-foreground text-[10px] font-bold">✓</span>}
                  </div>
                  <Star className="w-3.5 h-3.5 text-amber-500" />
                  <span className="font-medium">Save to My Foods inventory</span>
                </button>

                {saveToInventory && (
                  <div className="pl-6 space-y-1.5">
                    <Label htmlFor="inv-portion" className="text-xs">
                      Serving size label
                    </Label>
                    <Input
                      id="inv-portion"
                      type="text"
                      placeholder='e.g. "1 cup", "1 bowl", "3 oz"'
                      value={inventoryPortionLabel}
                      onChange={(e) => setInventoryPortionLabel(e.target.value)}
                      className="text-sm"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Will save: <strong>{description.trim()}</strong> · {calories || "?"} cal / {inventoryPortionLabel || "1 serving"}
                    </p>
                  </div>
                )}
              </div>
            </>
          )}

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
            <Button type="submit" className="flex-1" disabled={isPending}>
              {isPending ? "Saving…" : editEntry ? "Update" : "Add"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

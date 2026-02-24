"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { v4 as uuidv4 } from "uuid";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ColorDot } from "@/components/ColorDot";
import { useAddFood } from "@/hooks/useFood";
import { useCreateMeal, useDeleteMeal, useMeals } from "@/hooks/useMeals";
import { useSettings } from "@/hooks/useSettings";
import { useUnifiedSearch } from "@/hooks/useUnifiedSearch";
import { getColorLabel, COLOR_HEX } from "@/utils/colors";
import { todayStr } from "@/utils/dates";
import { cn } from "@/lib/utils";
import type { FoodColor, MealItem, Meal } from "@/types";
import { X, Plus, UtensilsCrossed, Star, Trash2, BookOpen, Search } from "lucide-react";

interface MealDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultDate?: string;
}

interface DraftItem extends MealItem {
  _id: string; // local key for UI
}

export function MealDialog({ open, onOpenChange, defaultDate = todayStr() }: MealDialogProps) {
  const { data: settings } = useSettings();
  const displayOrangeAsRed = settings?.display_orange_as_red ?? true;

  const addFood    = useAddFood();
  const createMeal = useCreateMeal();
  const deleteMeal = useDeleteMeal();
  const { data: savedMeals = [] } = useMeals();

  const [date, setDate]         = useState(defaultDate);
  const [items, setItems]       = useState<DraftItem[]>([]);
  const [mealName, setMealName] = useState("");
  const [saveMeal, setSaveMeal] = useState(false);
  const [view, setView]         = useState<"build" | "saved">("build");

  // item-adder mini form
  const [searchQ, setSearchQ]             = useState("");
  const [showDrop, setShowDrop]           = useState(false);
  const [hlIdx, setHlIdx]                 = useState(-1);
  const [addCal, setAddCal]               = useState("");
  const [addPortions, setAddPortions]     = useState("1");
  const [addColor, setAddColor]           = useState<FoodColor>("green");
  const [addDesc, setAddDesc]             = useState("");
  const [addPortionChips, setAddPortionChips] = useState<{ label: string; calories: number }[]>([]);

  const searchRef  = useRef<HTMLInputElement>(null);
  const dropRef    = useRef<HTMLDivElement>(null);
  const suggestions = useUnifiedSearch(searchQ, 8);

  // reset on open
  useEffect(() => {
    if (open) {
      setDate(defaultDate);
      setItems([]);
      setMealName("");
      setSaveMeal(false);
      setView("build");
      resetAdder();
    }
  }, [open, defaultDate]);

  function resetAdder() {
    setSearchQ("");
    setAddCal("");
    setAddPortions("1");
    setAddColor("green");
    setAddDesc("");
    setAddPortionChips([]);
    setShowDrop(false);
    setHlIdx(-1);
  }

  // click outside dropdown
  useEffect(() => {
    function h(e: MouseEvent) {
      if (
        dropRef.current && !dropRef.current.contains(e.target as Node) &&
        searchRef.current && !searchRef.current.contains(e.target as Node)
      ) setShowDrop(false);
    }
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const handleSearchChange = useCallback((val: string) => {
    setSearchQ(val);
    setAddDesc(val);
    setAddPortionChips([]);
    setHlIdx(-1);
    setShowDrop(val.trim().length >= 1);
  }, []);

  function selectResult(result: ReturnType<typeof useUnifiedSearch>[0]) {
    setShowDrop(false);
    setHlIdx(-1);

    if (result.type === "meal") {
      // Load a saved meal's items into the draft
      const meal = result.entry as Meal;
      const newItems: DraftItem[] = meal.items.map((it) => ({ ...it, _id: uuidv4() }));
      setItems((prev) => [...prev, ...newItems]);
      setMealName((n) => n || meal.name);
      resetAdder();
      return;
    }

    const entry = result.entry;
    setAddDesc(entry.name);
    setSearchQ(entry.name);
    setAddColor(entry.color as FoodColor);
    const chips = entry.portions;
    setAddPortionChips(chips);
    const def = (entry as { default_portion?: string }).default_portion;
    const defaultChip = def ? chips.find((p) => p.label === def) : chips[0];
    if (defaultChip) setAddCal(String(defaultChip.calories));
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showDrop || suggestions.length === 0) return;
    if (e.key === "ArrowDown")  { e.preventDefault(); setHlIdx((i) => Math.min(i + 1, suggestions.length - 1)); }
    else if (e.key === "ArrowUp")   { e.preventDefault(); setHlIdx((i) => Math.max(i - 1, 0)); }
    else if (e.key === "Enter" && hlIdx >= 0) { e.preventDefault(); selectResult(suggestions[hlIdx]); }
    else if (e.key === "Escape")  setShowDrop(false);
  }

  function addItem() {
    const cal = parseInt(addCal);
    const por = parseInt(addPortions);
    if (!addDesc.trim() || isNaN(cal) || cal < 0 || isNaN(por) || por < 1) return;

    setItems((prev) => [
      ...prev,
      { _id: uuidv4(), description: addDesc.trim(), color: addColor, calories: cal, portions: por },
    ]);
    resetAdder();
    searchRef.current?.focus();
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((i) => i._id !== id));
  }

  function loadSavedMeal(meal: Meal) {
    setItems((prev) => [
      ...prev,
      ...meal.items.map((it) => ({ ...it, _id: uuidv4() })),
    ]);
    setMealName((n) => n || meal.name);
    setView("build");
  }

  async function handleLog() {
    if (items.length === 0) return;

    // Save meal template if requested
    if (saveMeal && mealName.trim()) {
      await createMeal.mutateAsync({
        name: mealName.trim(),
        items: items.map(({ _id: _, ...rest }) => rest),
      }).catch(() => {});
    }

    // Log each item as a food entry
    for (const item of items) {
      await addFood.mutateAsync({
        date,
        color: item.color,
        calories: item.calories,
        portions: item.portions,
        description: item.description,
      }).catch(() => {});
    }

    onOpenChange(false);
  }

  const totalCal = items.reduce((s, i) => s + i.calories * i.portions, 0);
  const isLogging = addFood.isPending || createMeal.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UtensilsCrossed className="w-4 h-4" />
            Add Meal
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-1">
          {/* Date */}
          <div className="space-y-1.5">
            <Label htmlFor="meal-date">Date</Label>
            <Input
              id="meal-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              max={todayStr()}
            />
          </div>

          {/* View tabs */}
          <div className="flex rounded-lg bg-muted p-1 gap-1">
            <button
              type="button"
              onClick={() => setView("build")}
              className={cn(
                "flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold transition-all",
                view === "build" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Plus className="w-3 h-3" />
              Build meal
            </button>
            <button
              type="button"
              onClick={() => setView("saved")}
              className={cn(
                "flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold transition-all",
                view === "saved" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <BookOpen className="w-3 h-3" />
              Saved meals
              {savedMeals.length > 0 && (
                <span className="ml-1 bg-primary text-primary-foreground text-[10px] rounded-full px-1.5 py-0.5">
                  {savedMeals.length}
                </span>
              )}
            </button>
          </div>

          {/* ── Build meal view ─────────────────────────────────────────── */}
          {view === "build" && (
            <div className="space-y-3">
              {/* Food search */}
              <div className="space-y-1.5">
                <Label className="text-xs">Search & add food</Label>
                <div className="relative">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
                    <Input
                      ref={searchRef}
                      type="text"
                      placeholder="Search foods, meals…"
                      value={searchQ}
                      onChange={(e) => handleSearchChange(e.target.value)}
                      onKeyDown={handleKeyDown}
                      onFocus={() => suggestions.length > 0 && setShowDrop(true)}
                      autoComplete="off"
                      className="pl-8 text-sm"
                    />
                  </div>

                  {showDrop && suggestions.length > 0 && (
                    <div
                      ref={dropRef}
                      className="absolute z-50 top-full left-0 right-0 mt-1 rounded-xl border bg-popover shadow-lg overflow-hidden"
                    >
                      {suggestions.map((result, idx) => {
                        const isMeal   = result.type === "meal";
                        const isCustom = result.type === "custom";
                        const name = result.entry.name;
                        const firstPortion = result.type !== "meal" ? result.entry.portions[0] : null;

                        return (
                          <button
                            key={`${result.type}-${'id' in result.entry ? result.entry.id : result.entry.name}`}
                            type="button"
                            onMouseDown={(e) => { e.preventDefault(); selectResult(result); }}
                            className={cn(
                              "w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-left transition-colors",
                              idx === hlIdx ? "bg-accent text-accent-foreground" : "hover:bg-accent/50"
                            )}
                          >
                            {isMeal ? (
                              <UtensilsCrossed className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                            ) : isCustom ? (
                              <Star className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                            ) : (
                              <ColorDot color={(result.entry as { color: FoodColor }).color} size="sm" />
                            )}
                            <span className="flex-1 font-medium truncate">{name}</span>
                            {isMeal ? (
                              <span className="text-xs text-muted-foreground">
                                {(result.entry as Meal).items.length} items
                              </span>
                            ) : firstPortion ? (
                              <span className="text-xs text-muted-foreground">
                                {firstPortion.calories} cal
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Portion chips */}
              {addPortionChips.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {addPortionChips.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => setAddCal(String(chip.calories))}
                      className={cn(
                        "px-2 py-0.5 rounded-lg text-xs font-medium border transition-all",
                        addCal === String(chip.calories)
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border hover:bg-muted"
                      )}
                    >
                      {chip.label} · {chip.calories} cal
                    </button>
                  ))}
                </div>
              )}

              {/* Mini add form */}
              <div className="grid grid-cols-[1fr_auto] gap-2 items-end">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-[11px]">Cal / serving</Label>
                    <Input
                      type="number"
                      min="0"
                      max="9999"
                      placeholder="0"
                      value={addCal}
                      onChange={(e) => setAddCal(e.target.value)}
                      className="h-8 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px]">Servings</Label>
                    <Input
                      type="number"
                      min="1"
                      max="99"
                      placeholder="1"
                      value={addPortions}
                      onChange={(e) => setAddPortions(e.target.value)}
                      className="h-8 text-sm"
                    />
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={addItem}
                  disabled={!addDesc.trim() || !addCal}
                  className="h-8"
                >
                  <Plus className="w-3.5 h-3.5" />
                </Button>
              </div>

              {/* Color picker for new item */}
              <div className="flex gap-1.5">
                {(["green", "yellow", "orange"] as FoodColor[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAddColor(c)}
                    className={cn(
                      "flex-1 flex items-center justify-center gap-1 py-1 rounded-lg border-2 text-xs font-medium transition-all",
                      addColor === c ? "border-current" : "border-transparent bg-muted"
                    )}
                    style={addColor === c ? {
                      borderColor: COLOR_HEX[c],
                      color: c === "green" ? "#27ae60" : c === "yellow" ? "#d4ac0d" : "#d35400",
                      backgroundColor: COLOR_HEX[c] + "12",
                    } : {}}
                  >
                    <ColorDot color={c} size="sm" />
                    {getColorLabel(c, displayOrangeAsRed)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── Saved meals view ────────────────────────────────────────── */}
          {view === "saved" && (
            <div className="space-y-2">
              {savedMeals.length === 0 ? (
                <div className="py-6 text-center text-sm text-muted-foreground">
                  No saved meals yet.
                  <br />
                  <span className="text-xs">Build a meal and save it to see it here.</span>
                </div>
              ) : (
                savedMeals.map((meal) => (
                  <div
                    key={meal.id}
                    className="flex items-start gap-3 p-3 rounded-xl border bg-card hover:bg-accent/30 transition-colors group"
                  >
                    <UtensilsCrossed className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold">{meal.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {meal.items.length} items ·{" "}
                        {meal.items.reduce((s, i) => s + i.calories * i.portions, 0)} cal
                      </p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {meal.items.slice(0, 3).map((it, i) => (
                          <span key={i} className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                            <ColorDot color={it.color} size="sm" />
                            {it.description}
                            {i < Math.min(meal.items.length, 3) - 1 && ", "}
                          </span>
                        ))}
                        {meal.items.length > 3 && (
                          <span className="text-[10px] text-muted-foreground">+{meal.items.length - 3} more</span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() => loadSavedMeal(meal)}
                      >
                        Add
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-destructive/60 hover:text-destructive"
                        onClick={() => deleteMeal.mutate(meal.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ── Current items list ─────────────────────────────────────── */}
          {items.length > 0 && (
            <>
              <Separator />
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Meal items ({items.length})</Label>
                  <span className="text-xs font-semibold text-muted-foreground">{totalCal} cal total</span>
                </div>
                <div className="space-y-1">
                  {items.map((item) => (
                    <div
                      key={item._id}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-muted/50"
                    >
                      <ColorDot color={item.color} size="sm" />
                      <span className="flex-1 text-xs font-medium truncate">{item.description}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {item.calories}×{item.portions} = {item.calories * item.portions} cal
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItem(item._id)}
                        className="text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Save meal toggle */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setSaveMeal((v) => !v)}
                  className="flex items-center gap-2 text-sm w-full group"
                >
                  <div className={cn(
                    "w-4 h-4 rounded border-2 flex items-center justify-center transition-all flex-shrink-0",
                    saveMeal ? "bg-primary border-primary" : "border-muted-foreground group-hover:border-primary"
                  )}>
                    {saveMeal && <span className="text-primary-foreground text-[10px] font-bold">✓</span>}
                  </div>
                  <Star className="w-3.5 h-3.5 text-amber-500" />
                  <span className="font-medium">Save as meal template</span>
                </button>

                {saveMeal && (
                  <div className="pl-6">
                    <Input
                      type="text"
                      placeholder='e.g. "My usual breakfast"'
                      value={mealName}
                      onChange={(e) => setMealName(e.target.value)}
                      className="text-sm"
                    />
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
            <Button
              type="button"
              className="flex-1"
              disabled={items.length === 0 || isLogging}
              onClick={handleLog}
            >
              {isLogging
                ? "Logging…"
                : `Log ${items.length} item${items.length !== 1 ? "s" : ""}`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

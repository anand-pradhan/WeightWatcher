# WeightWatcher

A polished, minimal weight and food tracking web app — local-first, no account required.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Optional: Food Color Guide Image

Place your reference image at `public/image.png` to display it on the Guide page.

---

## Architecture

### Tech Stack

| Layer | Library |
|---|---|
| Framework | Next.js 15 (App Router) + TypeScript |
| Styling | Tailwind CSS v3 + custom design tokens |
| Components | Radix UI primitives (Dialog, Tabs, Select, etc.) |
| Charts | Recharts (LineChart + BarChart) |
| Local DB | Dexie.js (IndexedDB wrapper) |
| State / Async | TanStack Query (React Query v5) |
| Dates | date-fns v4 |
| Testing | Vitest + jsdom |

### Project Structure

```
src/
  app/
    page.tsx          # Home / Today
    weight/page.tsx   # Weight Trend
    food/page.tsx     # Food Log + Trends
    guide/page.tsx    # Food Color Guide
    layout.tsx        # Root layout with providers + nav
    globals.css       # CSS custom properties + Tailwind base
  components/
    ui/               # Primitive UI components (Button, Card, Dialog…)
    Navigation.tsx    # Bottom tab navigation
    WeightLogDialog.tsx
    FoodEntryDialog.tsx
    WeightLineChart.tsx
    FoodStackedBarChart.tsx
    SegmentedToggle.tsx
    RangeToggle.tsx
    ColorDot.tsx
    Providers.tsx     # QueryClientProvider wrapper
  db/
    db.ts             # Dexie schema definition
    crud.ts           # All DB operations + derived metrics
  hooks/
    useWeight.ts      # React Query hooks for weight
    useFood.ts        # React Query hooks for food
    useSettings.ts    # React Query hooks for settings
  lib/
    utils.ts          # cn() helper
  utils/
    weight.ts         # Unit conversion utilities
    dates.ts          # Date range helpers
    colors.ts         # Food color constants + helpers
  types/
    index.ts          # TypeScript interfaces
  tests/
    utils.test.ts     # Unit tests
```

---

## IndexedDB Details

Uses **Dexie.js** v4 for a typed, promise-based IndexedDB wrapper.

### Tables

**`weight_entries`**
- `id` — UUID primary key
- `date` — YYYY-MM-DD (indexed, logically unique via upsert)
- `weight_kg` — number (always stored in kg; display unit is a UI setting)
- `created_at` — Unix timestamp

**`food_entries`**
- `id` — UUID primary key
- `date` — YYYY-MM-DD (indexed)
- `color` — `'green' | 'yellow' | 'orange'`
- `calories` — integer (per portion)
- `portions` — integer (default 1)
- `description` — string (optional)
- `created_at` — Unix timestamp

**`settings`**
- `id` — `"singleton"` (single row)
- `preferred_unit` — `'lb' | 'kg'`
- `display_orange_as_red` — boolean
- `created_at` — Unix timestamp

### Business Rules

- **One weight entry per day**: implemented via `upsertWeightEntry` which checks for an existing date before insert/update.
- **Food totals**: `totalCalories = Σ(calories × portions)`, `totalPortions = Σ(portions)`
- **Streak**: consecutive days counting backwards from today with a weight entry
- **Weekly change**: today's weight minus the closest entry ≤ 7 days ago

---

## Charts

### WeightLineChart (Recharts `LineChart`)
- Smooth line with dot markers
- Optional 7-day moving average as a dashed secondary line
- Hover/click tooltip with date + weight
- Range toggles: 1W / 1M / 3M / 1Y / ALL (filters entries client-side)
- Dynamic Y-axis domain with padding
- Shows min/max in selected range below chart

### FoodStackedBarChart (Recharts `BarChart`)
- Stacked bars per day: Green (bottom) → Yellow → Orange (top)
- Toggle between **Calories** (`calories × portions`) and **Portions**
- Click a bar to highlight and show day breakdown
- Tooltip with color breakdown + percentages
- Period summary below: avg/day + color split %

---

## Data Persistence

All data is stored entirely in **IndexedDB** in the browser. No data is sent to any server. Data persists between sessions.

### Export / Import

Use the browser developer console to export/import JSON:

```js
// Export
const data = await import('./src/db/crud').then(m => m.exportData())
console.log(JSON.stringify(data))

// Import (paste data)
await import('./src/db/crud').then(m => m.importData(data))
```

---

## Running Tests

```bash
npm test
```

Tests cover:
- Weight unit conversion (kg ↔ lb)
- Food totals calculation (calories × portions, by color)
- Streak calculation (consecutive days logic)
- Weekly change calculation (7-day lookback)

---

## Acceptance Checklist

- [x] Home page with today's weight card + food summary + quick stats
- [x] Weight trend page with line chart + range toggles + min/max
- [x] Food page: Today tab with date selector, entries grouped by color
- [x] Food page: Trends tab with stacked bar chart + Calories/Portions toggle
- [x] Food Color Guide page with reference image + legend
- [x] Local-first: IndexedDB via Dexie, no auth, no backend
- [x] One weight entry per day (upsert)
- [x] Food totals: `calories × portions`
- [x] Streak count
- [x] Weekly change
- [x] `display_orange_as_red` setting toggle
- [x] `preferred_unit` setting (lb/kg)
- [x] Accessible components (keyboard nav, ARIA)
- [x] Responsive mobile-first layout
- [x] Unit tests (Vitest)

# WeightWatcher

A polished, minimal weight and food tracking web app — server-side SQLite persistence, multi-user auth, no external APIs required.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

The SQLite database is created automatically at `data/weighttracker.db` on first run. Sign up for an account to start tracking.

### Food Color Guide Image

Place your reference image at `public/image.png` to display it on the `/guide` page.

---

## Architecture

### Tech Stack

| Layer | Library |
|---|---|
| Framework | Next.js 15 (App Router) + TypeScript |
| Styling | Tailwind CSS v3 + shadcn/ui (Radix primitives) |
| Charts | Recharts (LineChart + BarChart) |
| Database | SQLite via `better-sqlite3` (server-side) |
| Auth | JWT (`jose`) + bcrypt (`bcryptjs`) + httpOnly cookies |
| State / Async | TanStack Query (React Query v5) |
| Dates | date-fns v4 |
| Testing | Vitest + jsdom |

### Project Structure

```
src/
  app/
    (app)/                  # Authenticated app routes
      page.tsx              # Home / Today
      weight/page.tsx       # Weight Trend
      food/page.tsx         # Food Log + Trends
      guide/page.tsx        # Food Color Guide
      layout.tsx            # App shell with bottom nav
    (auth)/                 # Public auth routes
      login/page.tsx
      signup/page.tsx
      layout.tsx
    api/
      auth/                 # login, logout, signup, me
      food/                 # GET (by date or range), POST, PUT /:id, DELETE /:id
      weight/               # GET, POST, DELETE /:id
      settings/             # GET, PUT
      custom-foods/         # GET, POST, PUT /:id, DELETE /:id
      meals/                # GET, POST, PUT /:id, DELETE /:id
      reset/                # DELETE (wipes all user data)
    globals.css
    layout.tsx              # Root layout + QueryClientProvider
  components/
    ui/                     # Button, Card, Dialog, Input, Label, Select, Separator, Slider, Tabs
    Navigation.tsx          # Bottom tab navigation
    WeightLogDialog.tsx     # Log / edit today's weight (with lb/kg slider)
    FoodEntryDialog.tsx     # Add / edit food entry (with autocomplete + portion picker)
    MealDialog.tsx          # Save and log saved meals
    WeightLineChart.tsx     # Recharts line chart
    FoodStackedBarChart.tsx # Recharts stacked bar chart
    SegmentedToggle.tsx     # Calories / Portions animated toggle
    RangeToggle.tsx         # 1W / 1M / 3M / 1Y / ALL range pills
    ColorDot.tsx            # Colored indicator dot
    Providers.tsx           # QueryClientProvider wrapper
  hooks/
    useWeight.ts            # React Query hooks for weight CRUD
    useFood.ts              # React Query hooks for food CRUD + trends
    useSettings.ts          # React Query hooks for user settings
    useCustomFoods.ts       # React Query hooks for custom food entries
    useMeals.ts             # React Query hooks for saved meals
    useUnifiedSearch.ts     # Merged search across built-in DB + custom foods + meals
  lib/
    sqlite.ts               # Database connection + schema init + migrations
    auth.ts                 # JWT sign/verify helpers + session extraction
    utils.ts                # cn() helper
  utils/
    weight.ts               # Unit conversion (kg ↔ lb)
    dates.ts                # Date range helpers (getRangeStart, todayStr)
    colors.ts               # Food color constants + label helpers
    food.ts                 # computeFoodTotals()
    metrics.ts              # computeStreakFromEntries, computeWeeklyChangeFromEntries
    recommendations.ts      # Calorie target split (Green 30%, Yellow 45%, Orange 25%)
    foodDatabase.ts         # ~200 built-in foods with portion options + calorie defaults
    foodColorDetection.ts   # Auto-detect food color from name (FOOD_COLOR_MAP)
  types/
    index.ts                # TypeScript interfaces for all entities
  tests/
    utils.test.ts           # Unit tests (Vitest)
```

---

## Database

All data is persisted server-side in a **SQLite** file at `data/weighttracker.db`.

> **Important:** The `data/` directory and all `*.db`, `*.db-wal`, `*.db-shm` files are excluded from git. Each deployment machine maintains its own independent database. Do not commit the database file.

### Schema

**`users`**
- `id` — UUID primary key
- `username` — unique login handle
- `display_name` — shown in UI
- `password_hash` — bcrypt hash
- `created_at` — Unix timestamp

**`weight_entries`**
- `id` — UUID primary key
- `user_id` — FK → users.id
- `date` — YYYY-MM-DD (unique per user via upsert logic)
- `weight_kg` — always stored in kg; display unit is a per-user setting
- `created_at` — Unix timestamp

**`food_entries`**
- `id` — UUID primary key
- `user_id` — FK → users.id
- `date` — YYYY-MM-DD (indexed)
- `color` — `'green' | 'yellow' | 'orange'`
- `calories` — integer (per portion)
- `portions` — integer (default 1)
- `description` — string (optional)
- `created_at` — Unix timestamp

**`settings`**
- `user_id` — PK (one row per user)
- `preferred_unit` — `'lb' | 'kg'` (default `'lb'`)
- `display_orange_as_red` — boolean (default `true`)
- `daily_calorie_target` — integer (default `2000`)
- `created_at` — Unix timestamp

**`custom_foods`**
- `id` — UUID primary key
- `user_id` — FK → users.id
- `name` — food name
- `color` — `'green' | 'yellow' | 'orange'`
- `portions` — JSON array of `PortionOption[]`
- `default_portion` — string label of default portion
- `created_at` — Unix timestamp

**`meals`**
- `id` — UUID primary key
- `user_id` — FK → users.id
- `name` — meal name
- `items` — JSON array of `MealItem[]` (each has color, calories, portions, description)
- `created_at` — Unix timestamp

### Schema Migrations

`src/lib/sqlite.ts` handles all migrations automatically on startup:
- `CREATE TABLE IF NOT EXISTS` — safe for any existing database
- `ALTER TABLE … ADD COLUMN` — idempotent, wrapped in try/catch
- `ALTER TABLE settings RENAME COLUMN id TO user_id` — one-time legacy fix
- **Orphan reassignment** — if rows have `user_id = ''` (pre-auth data) and there is exactly one user account, they are automatically reassigned to that user so old data is not lost after an auth migration

### Business Rules

- **One weight entry per day**: `POST /api/weight` upserts by `(user_id, date)`
- **Food totals**: `totalCalories = Σ(calories × portions)`, `totalPortions = Σ(portions)`
- **Streak**: consecutive days counting backwards from today with at least one weight entry
- **Weekly change**: today's weight minus the closest entry ≤ 7 days ago
- **Calorie targets**: Green 30% · Yellow 45% · Orange 25% of `daily_calorie_target`

---

## Authentication

- Signup creates a bcrypt-hashed user record
- Login issues a signed JWT stored as an httpOnly cookie (`ww_session`)
- `src/middleware.ts` protects all routes except `/login`, `/signup`, `/api/auth/*`
- Each API route extracts the session with `getSessionFromRequest()` and scopes all queries to `user_id`

---

## Charts

### WeightLineChart (`Recharts LineChart`)
- Smooth line with dot markers
- Optional 7-day moving average as a dashed secondary line
- Hover/click tooltip with date + weight
- Range toggles: 1W / 1M / 3M / 1Y / ALL
- Dynamic Y-axis domain with padding
- Min/max display for the selected range

### FoodStackedBarChart (`Recharts BarChart`)
- Stacked bars per day: Green (bottom) → Yellow → Orange (top)
- Toggle between **Calories** (`calories × portions`) and **Portions**
- Click a bar to highlight it and show a day breakdown card
- Tooltip with color breakdown + percentages
- Period summary: avg/day + color split vs target

---

## Food Intelligence

### Built-in Food Database (`src/utils/foodDatabase.ts`)
~200 foods organised by color with:
- Standard portion options (1 tsp, 1 tbsp, ¼ cup, ½ cup, 1 cup, 1 oz, 100g, etc.)
- Default calorie counts per portion
- Color pre-assignment

### Auto Color Detection (`src/utils/foodColorDetection.ts`)
When a user types a food name, `detectFoodColor()` looks up the `FOOD_COLOR_MAP` and pre-selects the color in the dialog.

### Unified Search (`src/hooks/useUnifiedSearch.ts`)
Autocomplete in the food entry dialog merges results from:
1. Saved meals (user-created)
2. Custom foods (user-created)
3. Built-in database

---

## Running Tests

```bash
npm test
```

Tests cover:
- Weight unit conversion (kg ↔ lb)
- Food totals calculation (`calories × portions`, by color)
- Streak calculation (consecutive days logic)
- Weekly change calculation (7-day lookback)
- Trend bucket fill (empty days default to zero)

---

## Deployment (e.g. Raspberry Pi)

1. Clone the repo and `npm install`
2. Set a strong `JWT_SECRET` environment variable (the default is for local dev only):
   ```bash
   export JWT_SECRET="your-random-secret-here"
   ```
3. `npm run build && npm start`
4. The `data/` directory is created automatically; make sure it is **not** in git and is **not** wiped between deployments (use a Docker volume or a path outside the repo if needed)

> If you previously ran a version of this app that used **IndexedDB** (Dexie.js), that data lived entirely in the browser and was not migrated to SQLite. You will need to re-enter any food entries from that period.

---

## Acceptance Checklist

- [x] Home page with today's weight card + food summary + quick stats (streak, 7-day change)
- [x] Weight trend page with line chart + range toggles + min/max + optional moving average
- [x] Food page: Today tab with date selector, entries grouped by color, edit/delete
- [x] Food page: Trends tab with stacked bar chart + Calories/Portions toggle + period summary
- [x] Food Color Guide page with reference image + legend
- [x] Server-side SQLite persistence — data survives deployments
- [x] Multi-user signup + login with JWT auth and data isolation
- [x] One weight entry per day (upsert)
- [x] Food totals: `calories × portions`
- [x] Calorie targets by color: Green 30%, Yellow 45%, Orange 25%
- [x] Per-user `daily_calorie_target` setting
- [x] `display_orange_as_red` setting toggle
- [x] `preferred_unit` setting (lb/kg) with slider input
- [x] Food autocomplete with built-in ~200 food database
- [x] Custom food entries (saved per user)
- [x] Saved meals (log multiple items at once)
- [x] Streak count + weekly change on home page
- [x] Accessible components (keyboard nav, ARIA labels)
- [x] Responsive mobile-first layout
- [x] Unit tests (Vitest)

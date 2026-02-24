import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "weighttracker.db");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;

  _db = new Database(DB_PATH);
  _db.pragma("journal_mode = WAL");
  // Foreign keys must be OFF while we run structural ALTER TABLE / DROP TABLE
  // migrations; we re-enable them after initSchema finishes.
  _db.pragma("foreign_keys = OFF");

  initSchema(_db);

  _db.pragma("foreign_keys = ON");
  return _db;
}

// ─── helpers ──────────────────────────────────────────────────────────────────

function tableExists(db: Database.Database, name: string): boolean {
  return !!db
    .prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?")
    .get(name);
}

function columnExists(db: Database.Database, table: string, column: string): boolean {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  return cols.some((c) => c.name === column);
}

function tryExec(db: Database.Database, sql: string, label: string): void {
  try {
    db.exec(sql);
  } catch (e) {
    // Most ALTER TABLE failures just mean the column/index already exists — safe to ignore.
    console.warn(`[sqlite] ${label} skipped (already applied or not needed):`, (e as Error).message);
  }
}

// ─── schema ───────────────────────────────────────────────────────────────────

function initSchema(db: Database.Database): void {
  // ── Step 1: Create all tables (idempotent — never destroys data) ────────────
  //
  // IMPORTANT: We deliberately DO NOT use DROP TABLE anywhere here.
  // Previous versions of this code wiped food_entries + weight_entries when
  // the `users` table was absent (pre-auth schema). That caused data loss on
  // Raspberry Pi deployments because:
  //   a) The auto-wipe removed all rows from both tables, or
  //   b) The migration added user_id with DEFAULT '' making old rows invisible
  //      to newly logged-in users who had a real user_id.
  //
  // Instead we migrate forward-only, preserving every existing row.

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            TEXT    PRIMARY KEY,
      username      TEXT    UNIQUE NOT NULL,
      display_name  TEXT    NOT NULL DEFAULT '',
      password_hash TEXT    NOT NULL,
      created_at    INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS weight_entries (
      id          TEXT    PRIMARY KEY,
      user_id     TEXT    NOT NULL DEFAULT '',
      date        TEXT    NOT NULL,
      weight_kg   REAL    NOT NULL,
      created_at  INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS food_entries (
      id          TEXT    PRIMARY KEY,
      user_id     TEXT    NOT NULL DEFAULT '',
      date        TEXT    NOT NULL,
      color       TEXT    NOT NULL DEFAULT 'green',
      calories    INTEGER NOT NULL DEFAULT 0,
      portions    INTEGER NOT NULL DEFAULT 1,
      description TEXT,
      created_at  INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      user_id               TEXT    PRIMARY KEY,
      preferred_unit        TEXT    NOT NULL DEFAULT 'lb',
      display_orange_as_red INTEGER NOT NULL DEFAULT 1,
      daily_calorie_target  INTEGER NOT NULL DEFAULT 2000,
      created_at            INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS custom_foods (
      id              TEXT    PRIMARY KEY,
      user_id         TEXT    NOT NULL DEFAULT '',
      name            TEXT    NOT NULL,
      color           TEXT    NOT NULL DEFAULT 'green',
      portions        TEXT    NOT NULL DEFAULT '[]',
      default_portion TEXT,
      created_at      INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS meals (
      id         TEXT    PRIMARY KEY,
      user_id    TEXT    NOT NULL DEFAULT '',
      name       TEXT    NOT NULL,
      items      TEXT    NOT NULL DEFAULT '[]',
      created_at INTEGER NOT NULL
    );
  `);

  // ── Step 2: Add missing columns to tables that predate this schema ──────────
  //
  // These run against old databases that were created before a column existed.
  // Each is wrapped in try/catch so repeated deployments are safe.

  if (!columnExists(db, "weight_entries", "user_id"))
    tryExec(db, "ALTER TABLE weight_entries ADD COLUMN user_id TEXT NOT NULL DEFAULT ''", "weight_entries.user_id");

  if (!columnExists(db, "food_entries", "user_id"))
    tryExec(db, "ALTER TABLE food_entries ADD COLUMN user_id TEXT NOT NULL DEFAULT ''", "food_entries.user_id");

  if (!columnExists(db, "settings", "daily_calorie_target"))
    tryExec(db, "ALTER TABLE settings ADD COLUMN daily_calorie_target INTEGER NOT NULL DEFAULT 2000", "settings.daily_calorie_target");

  if (!columnExists(db, "settings", "created_at"))
    tryExec(db, "ALTER TABLE settings ADD COLUMN created_at INTEGER NOT NULL DEFAULT 0", "settings.created_at");

  // ── Step 3: Rename legacy column settings.id → settings.user_id ─────────────
  //
  // The original single-user schema used 'id' as the primary key column name.
  // Multi-user queries reference it as 'user_id', so we rename it once.

  const settingsCols = db.prepare("PRAGMA table_info(settings)").all() as Array<{ name: string; pk: number }>;
  const hasOldIdPk   = settingsCols.some((c) => c.name === "id" && c.pk === 1);
  const hasUserIdCol = settingsCols.some((c) => c.name === "user_id");

  if (hasOldIdPk && !hasUserIdCol) {
    tryExec(db, "ALTER TABLE settings RENAME COLUMN id TO user_id", "settings RENAME id→user_id");
  }

  // ── Step 4: Reassign orphaned rows (user_id = '') to the first real user ─────
  //
  // This fixes data that existed BEFORE auth was introduced. Those rows have
  // user_id = '' (the DEFAULT used when the column was first added). We reassign
  // them to the first (and usually only) user in the database so they become
  // visible again after login.
  //
  // This runs only if there is exactly one user account — safe to do automatically.
  // With multiple users we can't guess ownership, so we leave orphaned rows alone
  // and log a warning instead.

  if (tableExists(db, "users")) {
    const users = db.prepare("SELECT id FROM users ORDER BY created_at ASC").all() as Array<{ id: string }>;

    if (users.length === 1) {
      const { id: uid } = users[0];
      const orphanedWeight = (db.prepare("SELECT COUNT(*) as n FROM weight_entries WHERE user_id = ''").get() as { n: number }).n;
      const orphanedFood   = (db.prepare("SELECT COUNT(*) as n FROM food_entries   WHERE user_id = ''").get() as { n: number }).n;

      if (orphanedWeight > 0) {
        db.prepare("UPDATE weight_entries SET user_id = ? WHERE user_id = ''").run(uid);
        console.info(`[sqlite] Reassigned ${orphanedWeight} orphaned weight_entries to user ${uid}`);
      }
      if (orphanedFood > 0) {
        db.prepare("UPDATE food_entries SET user_id = ? WHERE user_id = ''").run(uid);
        console.info(`[sqlite] Reassigned ${orphanedFood} orphaned food_entries to user ${uid}`);
      }
    } else if (users.length > 1) {
      const orphanedWeight = (db.prepare("SELECT COUNT(*) as n FROM weight_entries WHERE user_id = ''").get() as { n: number }).n;
      const orphanedFood   = (db.prepare("SELECT COUNT(*) as n FROM food_entries   WHERE user_id = ''").get() as { n: number }).n;
      if (orphanedWeight + orphanedFood > 0) {
        console.warn(
          `[sqlite] WARNING: ${orphanedWeight} weight_entries and ${orphanedFood} food_entries ` +
          `have user_id='' (pre-auth data) but multiple user accounts exist. ` +
          `Cannot auto-reassign — use the admin reset or manually UPDATE these rows.`
        );
      }
    }
  }

  // ── Step 5: Indexes ───────────────────────────────────────────────────────────
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_weight_user_date  ON weight_entries(user_id, date);
    CREATE INDEX IF NOT EXISTS idx_food_user_date    ON food_entries(user_id, date);
    CREATE INDEX IF NOT EXISTS idx_custom_foods_user ON custom_foods(user_id);
    CREATE INDEX IF NOT EXISTS idx_meals_user        ON meals(user_id);
  `);
}

import Dexie, { type Table } from "dexie";
import type { WeightEntry, FoodEntry, AppSettings } from "@/types";

export class AppDB extends Dexie {
  weight_entries!: Table<WeightEntry, string>;
  food_entries!: Table<FoodEntry, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super("WeightWatcherDB");

    this.version(1).stores({
      weight_entries: "id, date, created_at",
      food_entries: "id, date, color, created_at",
      settings: "id",
    });
  }
}

export const db = new AppDB();

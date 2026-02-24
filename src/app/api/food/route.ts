import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/sqlite";
import { getSessionFromRequest } from "@/lib/auth";
import { v4 as uuidv4 } from "uuid";
import { eachDayOfInterval, format, parseISO } from "date-fns";
import { computeFoodTotals } from "@/utils/food";
import type { FoodEntry, DayFoodTrend } from "@/types";

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = getDb();
    const { searchParams } = req.nextUrl;
    const date  = searchParams.get("date");
    const start = searchParams.get("start");
    const end   = searchParams.get("end");

    // Trend mode
    if (start && end) {
      const rows = db
        .prepare(
          "SELECT * FROM food_entries WHERE user_id = ? AND date >= ? AND date <= ? ORDER BY date ASC"
        )
        .all(session.userId, start, end) as FoodEntry[];

      const byDate: Record<string, FoodEntry[]> = {};
      for (const e of rows) (byDate[e.date] ??= []).push(e);

      const days = eachDayOfInterval({ start: parseISO(start), end: parseISO(end) });
      const trend: DayFoodTrend[] = days.map((day) => {
        const d = format(day, "yyyy-MM-dd");
        return { date: d, ...computeFoodTotals(byDate[d] ?? []) };
      });

      return NextResponse.json(trend);
    }

    // Single day mode
    if (date) {
      const entries = db
        .prepare("SELECT * FROM food_entries WHERE user_id = ? AND date = ? ORDER BY created_at ASC")
        .all(session.userId, date) as FoodEntry[];
      return NextResponse.json(entries);
    }

    return NextResponse.json({ error: "Provide date or start+end" }, { status: 400 });
  } catch (err) {
    console.error("[GET /api/food]", err);
    return NextResponse.json({ error: "Failed to fetch" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = getDb();
    const body: Omit<FoodEntry, "id" | "created_at"> = await req.json();
    const { date, color, calories, portions = 1, description = "" } = body;

    if (!date || !color || calories == null) {
      return NextResponse.json({ error: "date, color, calories required" }, { status: 400 });
    }

    const entry: FoodEntry = {
      id: uuidv4(), date, color, calories, portions, description,
      created_at: Date.now(),
    };
    db.prepare(
      "INSERT INTO food_entries (id, user_id, date, color, calories, portions, description, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    ).run(entry.id, session.userId, entry.date, entry.color, entry.calories, entry.portions, entry.description, entry.created_at);

    return NextResponse.json(entry, { status: 201 });
  } catch (err) {
    console.error("[POST /api/food]", err);
    return NextResponse.json({ error: "Failed to add" }, { status: 500 });
  }
}

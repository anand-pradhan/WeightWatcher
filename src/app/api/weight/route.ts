import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/sqlite";
import { getSessionFromRequest } from "@/lib/auth";
import { v4 as uuidv4 } from "uuid";
import { format, subDays, subMonths, subYears } from "date-fns";
import type { WeightEntry } from "@/types";

function rangeStart(range: string | null): string | null {
  const today = new Date();
  switch (range) {
    case "1W": return format(subDays(today, 7), "yyyy-MM-dd");
    case "1M": return format(subMonths(today, 1), "yyyy-MM-dd");
    case "3M": return format(subMonths(today, 3), "yyyy-MM-dd");
    case "1Y": return format(subYears(today, 1), "yyyy-MM-dd");
    default:   return null;
  }
}

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = getDb();
    const range = req.nextUrl.searchParams.get("range");
    const start = rangeStart(range);

    let entries: WeightEntry[];
    if (start) {
      entries = db
        .prepare("SELECT * FROM weight_entries WHERE user_id = ? AND date >= ? ORDER BY date ASC")
        .all(session.userId, start) as WeightEntry[];
    } else {
      entries = db
        .prepare("SELECT * FROM weight_entries WHERE user_id = ? ORDER BY date ASC")
        .all(session.userId) as WeightEntry[];
    }

    return NextResponse.json(entries);
  } catch (err) {
    console.error("[GET /api/weight]", err);
    return NextResponse.json({ error: "Failed to fetch" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = getDb();
    const { date, weight_kg }: { date: string; weight_kg: number } = await req.json();

    if (!date || typeof weight_kg !== "number") {
      return NextResponse.json({ error: "date and weight_kg required" }, { status: 400 });
    }

    const existing = db
      .prepare("SELECT * FROM weight_entries WHERE user_id = ? AND date = ?")
      .get(session.userId, date) as WeightEntry | undefined;

    if (existing) {
      db.prepare("UPDATE weight_entries SET weight_kg = ? WHERE id = ? AND user_id = ?")
        .run(weight_kg, existing.id, session.userId);
      return NextResponse.json({ ...existing, weight_kg });
    }

    const entry: WeightEntry = { id: uuidv4(), date, weight_kg, created_at: Date.now() };
    db.prepare(
      "INSERT INTO weight_entries (id, user_id, date, weight_kg, created_at) VALUES (?, ?, ?, ?, ?)"
    ).run(entry.id, session.userId, entry.date, entry.weight_kg, entry.created_at);

    return NextResponse.json(entry, { status: 201 });
  } catch (err) {
    console.error("[POST /api/weight]", err);
    return NextResponse.json({ error: "Failed to save" }, { status: 500 });
  }
}

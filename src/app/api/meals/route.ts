import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { getDb } from "@/lib/sqlite";
import { getSessionFromRequest } from "@/lib/auth";
import type { Meal, MealItem } from "@/types";

type RawMeal = {
  id: string;
  user_id: string;
  name: string;
  items: string;
  created_at: number;
};

function rowToMeal(row: RawMeal): Meal {
  return {
    id: row.id,
    name: row.name,
    items: JSON.parse(row.items) as MealItem[],
    created_at: row.created_at,
  };
}

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = getDb();
    const rows = db
      .prepare("SELECT * FROM meals WHERE user_id = ? ORDER BY created_at DESC")
      .all(session.userId) as RawMeal[];
    return NextResponse.json(rows.map(rowToMeal));
  } catch (err) {
    console.error("[GET /api/meals]", err);
    return NextResponse.json({ error: "Failed to fetch meals" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = getDb();
    const body = (await req.json()) as { name: string; items: MealItem[] };

    if (!body.name?.trim()) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const id = uuidv4();
    db.prepare(
      `INSERT INTO meals (id, user_id, name, items, created_at)
       VALUES (?, ?, ?, ?, ?)`
    ).run(id, session.userId, body.name.trim(), JSON.stringify(body.items ?? []), Date.now());

    const row = db.prepare("SELECT * FROM meals WHERE id = ?").get(id) as RawMeal;
    return NextResponse.json(rowToMeal(row), { status: 201 });
  } catch (err) {
    console.error("[POST /api/meals]", err);
    return NextResponse.json({ error: "Failed to create meal" }, { status: 500 });
  }
}

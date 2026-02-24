import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { getDb } from "@/lib/sqlite";
import { getSessionFromRequest } from "@/lib/auth";
import type { CustomFood, PortionOption } from "@/types";

type RawCustomFood = {
  id: string;
  user_id: string;
  name: string;
  color: string;
  portions: string;
  default_portion: string | null;
  created_at: number;
};

function rowToCustomFood(row: RawCustomFood): CustomFood {
  return {
    id: row.id,
    name: row.name,
    color: row.color as CustomFood["color"],
    portions: JSON.parse(row.portions) as PortionOption[],
    default_portion: row.default_portion ?? undefined,
    created_at: row.created_at,
  };
}

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = getDb();
    const rows = db
      .prepare("SELECT * FROM custom_foods WHERE user_id = ? ORDER BY name ASC")
      .all(session.userId) as RawCustomFood[];
    return NextResponse.json(rows.map(rowToCustomFood));
  } catch (err) {
    console.error("[GET /api/custom-foods]", err);
    return NextResponse.json({ error: "Failed to fetch custom foods" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = getDb();
    const body = (await req.json()) as {
      name: string;
      color: string;
      portions?: PortionOption[];
      default_portion?: string;
    };

    if (!body.name?.trim()) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const id = uuidv4();
    db.prepare(
      `INSERT INTO custom_foods (id, user_id, name, color, portions, default_portion, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      session.userId,
      body.name.trim(),
      body.color ?? "green",
      JSON.stringify(body.portions ?? []),
      body.default_portion ?? null,
      Date.now(),
    );

    const row = db.prepare("SELECT * FROM custom_foods WHERE id = ?").get(id) as RawCustomFood;
    return NextResponse.json(rowToCustomFood(row), { status: 201 });
  } catch (err) {
    console.error("[POST /api/custom-foods]", err);
    return NextResponse.json({ error: "Failed to create custom food" }, { status: 500 });
  }
}

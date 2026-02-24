import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/sqlite";
import { getSessionFromRequest } from "@/lib/auth";
import type { FoodEntry } from "@/types";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, { params }: Ctx) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = getDb();
    const { id } = await params;
    const body: Partial<Omit<FoodEntry, "id" | "created_at">> = await req.json();

    const fields = Object.keys(body) as (keyof typeof body)[];
    if (fields.length === 0) return NextResponse.json({ error: "No fields to update" }, { status: 400 });

    const setClauses = fields.map((f) => `${f} = ?`).join(", ");
    const values = fields.map((f) => body[f]);

    db.prepare(`UPDATE food_entries SET ${setClauses} WHERE id = ? AND user_id = ?`)
      .run(...values, id, session.userId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[PUT /api/food/[id]]", err);
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = getDb();
    const { id } = await params;
    db.prepare("DELETE FROM food_entries WHERE id = ? AND user_id = ?").run(id, session.userId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/food/[id]]", err);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}

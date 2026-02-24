import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/sqlite";
import { getSessionFromRequest } from "@/lib/auth";
import type { MealItem } from "@/types";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  try {
    const db = getDb();
    const body = (await req.json()) as { name?: string; items?: MealItem[] };

    const existing = db
      .prepare("SELECT id FROM meals WHERE id = ? AND user_id = ?")
      .get(id, session.userId);
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const p: Record<string, unknown> = { id, user_id: session.userId };
    const parts: string[] = [];
    if (body.name  !== undefined) { parts.push("name = @name");   p.name  = body.name.trim(); }
    if (body.items !== undefined) { parts.push("items = @items"); p.items = JSON.stringify(body.items); }

    if (parts.length > 0) {
      db.prepare(`UPDATE meals SET ${parts.join(", ")} WHERE id = @id AND user_id = @user_id`).run(p);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[PUT /api/meals/:id]", err);
    return NextResponse.json({ error: "Failed to update meal" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  try {
    const db = getDb();
    db.prepare("DELETE FROM meals WHERE id = ? AND user_id = ?").run(id, session.userId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/meals/:id]", err);
    return NextResponse.json({ error: "Failed to delete meal" }, { status: 500 });
  }
}

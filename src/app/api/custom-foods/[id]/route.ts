import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/sqlite";
import { getSessionFromRequest } from "@/lib/auth";
import type { PortionOption } from "@/types";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  try {
    const db = getDb();
    const body = (await req.json()) as {
      name?: string;
      color?: string;
      portions?: PortionOption[];
      default_portion?: string;
    };

    const existing = db
      .prepare("SELECT id FROM custom_foods WHERE id = ? AND user_id = ?")
      .get(id, session.userId);
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const parts: string[] = [];
    const p: Record<string, unknown> = { id, user_id: session.userId };

    if (body.name !== undefined)           { parts.push("name = @name");           p.name = body.name.trim(); }
    if (body.color !== undefined)          { parts.push("color = @color");          p.color = body.color; }
    if (body.portions !== undefined)       { parts.push("portions = @portions");    p.portions = JSON.stringify(body.portions); }
    if (body.default_portion !== undefined){ parts.push("default_portion = @default_portion"); p.default_portion = body.default_portion; }

    if (parts.length > 0) {
      db.prepare(`UPDATE custom_foods SET ${parts.join(", ")} WHERE id = @id AND user_id = @user_id`).run(p);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[PUT /api/custom-foods/:id]", err);
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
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
    db.prepare("DELETE FROM custom_foods WHERE id = ? AND user_id = ?").run(id, session.userId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/custom-foods/:id]", err);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}

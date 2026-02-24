import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/sqlite";
import { getSessionFromRequest } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = getDb();
    const { id } = await params;
    // user_id check ensures users can only delete their own entries
    db.prepare("DELETE FROM weight_entries WHERE id = ? AND user_id = ?").run(id, session.userId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/weight/[id]]", err);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}

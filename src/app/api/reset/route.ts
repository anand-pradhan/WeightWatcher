import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/sqlite";
import { getSessionFromRequest } from "@/lib/auth";

export async function DELETE(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = getDb();
    // Only deletes the current user's data — other users are unaffected
    db.prepare("DELETE FROM food_entries   WHERE user_id = ?").run(session.userId);
    db.prepare("DELETE FROM weight_entries WHERE user_id = ?").run(session.userId);
    db.prepare("DELETE FROM settings       WHERE user_id = ?").run(session.userId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/reset]", err);
    return NextResponse.json({ error: "Failed to reset" }, { status: 500 });
  }
}

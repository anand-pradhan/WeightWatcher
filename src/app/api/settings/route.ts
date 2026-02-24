import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/sqlite";
import { getSessionFromRequest } from "@/lib/auth";
import type { AppSettings } from "@/types";

type RawSettings = {
  user_id: string;
  preferred_unit: string;
  display_orange_as_red: number;
  daily_calorie_target: number;
  created_at: number;
};

function defaultSettings(userId: string): AppSettings {
  return {
    id: userId,
    preferred_unit: "lb",
    display_orange_as_red: true,
    daily_calorie_target: 2000,
    created_at: Date.now(),
  };
}

function rowToSettings(row: RawSettings): AppSettings {
  return {
    id: row.user_id,
    preferred_unit: row.preferred_unit as "lb" | "kg",
    display_orange_as_red: Boolean(row.display_orange_as_red),
    daily_calorie_target: row.daily_calorie_target ?? 2000,
    created_at: row.created_at,
  };
}

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = getDb();
    const row = db
      .prepare("SELECT * FROM settings WHERE user_id = ?")
      .get(session.userId) as RawSettings | undefined;

    return NextResponse.json(row ? rowToSettings(row) : defaultSettings(session.userId));
  } catch (err) {
    console.error("[GET /api/settings]", err);
    return NextResponse.json(defaultSettings(session.userId));
  }
}

export async function PUT(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = getDb();
    const body = (await req.json()) as Partial<Pick<AppSettings, "preferred_unit" | "display_orange_as_red" | "daily_calorie_target">>;

    const existing = db
      .prepare("SELECT user_id FROM settings WHERE user_id = ?")
      .get(session.userId);

    if (existing) {
      const parts: string[] = [];
      const params: Record<string, unknown> = { user_id: session.userId };

      if ("preferred_unit" in body && body.preferred_unit !== undefined) {
        parts.push("preferred_unit = @preferred_unit");
        params.preferred_unit = body.preferred_unit;
      }
      if ("display_orange_as_red" in body && body.display_orange_as_red !== undefined) {
        parts.push("display_orange_as_red = @display_orange_as_red");
        params.display_orange_as_red = body.display_orange_as_red ? 1 : 0;
      }
      if ("daily_calorie_target" in body && body.daily_calorie_target !== undefined) {
        const target = Number(body.daily_calorie_target);
        if (!isNaN(target) && target >= 500 && target <= 10000) {
          parts.push("daily_calorie_target = @daily_calorie_target");
          params.daily_calorie_target = Math.round(target);
        }
      }

      if (parts.length === 0) return NextResponse.json({ ok: true });
      db.prepare(`UPDATE settings SET ${parts.join(", ")} WHERE user_id = @user_id`).run(params);
    } else {
      // First-time row creation
      const target = Number(body.daily_calorie_target ?? 2000);
      db.prepare(
        `INSERT INTO settings (user_id, preferred_unit, display_orange_as_red, daily_calorie_target, created_at)
         VALUES (@user_id, @preferred_unit, @display_orange_as_red, @daily_calorie_target, @created_at)`
      ).run({
        user_id: session.userId,
        preferred_unit: body.preferred_unit ?? "lb",
        display_orange_as_red: body.display_orange_as_red !== false ? 1 : 0,
        daily_calorie_target: !isNaN(target) ? Math.round(target) : 2000,
        created_at: Date.now(),
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[PUT /api/settings]", err);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}

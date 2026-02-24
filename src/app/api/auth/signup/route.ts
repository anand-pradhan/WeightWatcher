import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import { getDb } from "@/lib/sqlite";
import { signToken, SESSION_COOKIE } from "@/lib/auth";
import type { User } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const { username, password, displayName = "" } = await req.json();

    if (!username || !password) {
      return NextResponse.json({ error: "Username and password are required." }, { status: 400 });
    }

    const u = (username as string).trim().toLowerCase();
    if (u.length < 3) {
      return NextResponse.json({ error: "Username must be at least 3 characters." }, { status: 400 });
    }
    if ((password as string).length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare("SELECT id FROM users WHERE username = ?").get(u);
    if (existing) {
      return NextResponse.json({ error: "Username is already taken." }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user: User = {
      id: uuidv4(),
      username: u,
      display_name: (displayName as string).trim() || u,
      password_hash: passwordHash,
      created_at: Date.now(),
    };

    db.prepare(
      "INSERT INTO users (id, username, display_name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)"
    ).run(user.id, user.username, user.display_name, user.password_hash, user.created_at);

    const token = await signToken({
      userId: user.id,
      username: user.username,
      displayName: user.display_name,
    });

    const res = NextResponse.json({ ok: true, username: user.username, displayName: user.display_name });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });
    return res;
  } catch (err) {
    console.error("[POST /api/auth/signup]", err);
    return NextResponse.json({ error: "Sign up failed. Please try again." }, { status: 500 });
  }
}

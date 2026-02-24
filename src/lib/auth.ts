import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

// Use env variable in production; falls back to a local dev secret
const RAW_SECRET = process.env.JWT_SECRET ?? "ww-local-dev-secret-change-in-production";
const JWT_SECRET = new TextEncoder().encode(RAW_SECRET);

export const SESSION_COOKIE = "ww_session";
const EXPIRY = "30d";

export interface SessionUser {
  userId: string;
  username: string;
  displayName: string;
}

// ─── Token helpers ────────────────────────────────────────────────────────────

export async function signToken(user: SessionUser): Promise<string> {
  return new SignJWT({ ...user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(EXPIRY)
    .sign(JWT_SECRET);
}

export async function verifyToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as SessionUser;
  } catch {
    return null;
  }
}

// ─── Server-side session helpers ──────────────────────────────────────────────

/** Read + verify session from the request cookie (for API routes). */
export async function getSessionFromRequest(
  req: NextRequest
): Promise<SessionUser | null> {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifyToken(token);
}

/** Read + verify session using Next.js `cookies()` (for Server Components / Route Handlers). */
export async function getSession(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifyToken(token);
}

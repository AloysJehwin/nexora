import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { env } from "./config";

/**
 * Dashboard sign-in. Two roles: the operator (ADMIN_TOKEN) and a read-only viewer (VIEWER_TOKEN,
 * for demos and judges). The session cookie is "role.expiry.signature", signed with a key derived
 * from both tokens, so rotating either token signs everyone out.
 */

export type Role = "operator" | "viewer";
const COOKIE = "nx_session";
const TTL_S = 12 * 3600;

function key(): Buffer | null {
  const e = env();
  if (!e.ADMIN_TOKEN && !e.VIEWER_TOKEN) return null;
  return createHash("sha256").update(`nexora-session|${e.ADMIN_TOKEN ?? ""}|${e.VIEWER_TOKEN ?? ""}`).digest();
}

const sign = (k: Buffer, payload: string) => createHmac("sha256", k).update(payload).digest("base64url");

function same(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Which role a submitted token grants, if any. */
export function roleForToken(token: string): Role | null {
  const e = env();
  if (e.ADMIN_TOKEN && same(token, e.ADMIN_TOKEN)) return "operator";
  if (e.VIEWER_TOKEN && same(token, e.VIEWER_TOKEN)) return "viewer";
  return null;
}

export async function startSession(role: Role): Promise<void> {
  const k = key();
  if (!k) throw new Error("No dashboard tokens are configured.");
  const payload = `${role}.${Math.floor(Date.now() / 1000) + TTL_S}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(k, payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: TTL_S,
    path: "/",
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function currentRole(): Promise<Role | null> {
  const k = key();
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!k || !raw) return null;
  const [role, exp, sig] = raw.split(".");
  if (!role || !exp || !sig || !same(sig, sign(k, `${role}.${exp}`))) return null;
  if (Number(exp) < Date.now() / 1000) return null;
  return role === "operator" || role === "viewer" ? role : null;
}

import "server-only";
import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, inArray, sql } from "drizzle-orm";
import { getDb, users, loginAttempts } from "@/lib/db";

const COOKIE = "dzone_admin_session";
const TTL = 60 * 60 * 8;
const roles = ["ADMIN", "SUPER_ADMIN"] as const;
function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value || Buffer.byteLength(value) < 32) throw new Error("Configure AUTH_SECRET with at least 32 bytes.");
  return value;
}
function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}
function equal(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
export async function verifyPassword(password: string, stored: string | null) {
  const [algorithm, salt, hash] = (stored ?? "").split("$");
  const valid = algorithm === "scrypt" && /^[a-f0-9]{32}$/.test(salt ?? "") && /^[a-f0-9]{128}$/.test(hash ?? "");
  const actual = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, valid ? Buffer.from(salt, "hex") : Buffer.alloc(16), 64,
      { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (error, key) => error ? reject(error) : resolve(key));
  });
  return valid && timingSafeEqual(actual, Buffer.from(hash, "hex"));
}
export async function allowLogin(email: string) {
  const h = await headers();
  const ip = h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const db = getDb();
  // Each key has an atomic database-backed 15-minute window.
  for (const [value, max] of [[`ip:${ip}`, 30], [`email:${email}`, 8]] as const) {
    const key = createHmac("sha256", secret()).update("throttle:" + value).digest("hex");
    const expired = sql`${loginAttempts.windowStartedAt} <= now() - interval '15 minutes'`;
    const [row] = await db.insert(loginAttempts).values({ key, attempts: 1, windowStartedAt: new Date() })
      .onConflictDoUpdate({ target: loginAttempts.key, set: {
        attempts: sql`case when ${expired} then 1 else least(${loginAttempts.attempts} + 1, 1000000) end`,
        windowStartedAt: sql`case when ${expired} then now() else ${loginAttempts.windowStartedAt} end`,
      }}).returning({ attempts: loginAttempts.attempts });
    if (!row || row.attempts > max) return false;
  }
  return true;
}
export async function startAdminSession(id: string, passwordHash: string) {
  const payload = Buffer.from(JSON.stringify({ id, exp: Math.floor(Date.now()/1000)+TTL,
    nonce: randomBytes(16).toString("hex"), version: sign("password:" + passwordHash) })).toString("base64url");
  (await cookies()).set(COOKIE, payload + "." + sign(payload), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: TTL,
  });
}
export async function endAdminSession() { (await cookies()).delete(COOKIE); }
export async function currentAdmin() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra || !equal(signature, sign(payload))) return null;
  let data: {id: string; exp: number; version: string};
  try { data = JSON.parse(Buffer.from(payload, "base64url").toString()); } catch { return null; }
  if (!data || !/^[0-9a-f-]{36}$/i.test(data.id) || !Number.isFinite(data.exp) ||
      data.exp <= Math.floor(Date.now()/1000) || typeof data.version !== "string") return null;
  const [user] = await getDb().select().from(users).where(and(eq(users.id, data.id),
    eq(users.isActive, true), inArray(users.role, [...roles]))).limit(1);
  if (!user?.passwordHash || !equal(data.version, sign("password:" + user.passwordHash))) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}
export async function requireAdmin() {
  const user = await currentAdmin();
  if (!user) redirect("/admin/login");
  return user;
}

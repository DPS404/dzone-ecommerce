"use server";
import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, users } from "@/lib/db";
import { allowLogin, verifyPassword, startAdminSession, endAdminSession } from "@/lib/auth";

const credentials = z.object({ email: z.email().max(255), password: z.string().min(1).max(256) });
export async function login(form: FormData) {
  const parsed = credentials.safeParse({ email: String(form.get("email") ?? "").trim().toLowerCase(),
    password: form.get("password") });
  if (!parsed.success) redirect("/admin/login?error=invalid");
  const { email, password } = parsed.data;
  if (!(await allowLogin(email))) redirect("/admin/login?error=limited");
  const [user] = await getDb().select().from(users).where(eq(sql`lower(${users.email})`, email)).limit(1);
  const valid = await verifyPassword(password, user?.passwordHash ?? null);
  if (!valid || !user?.passwordHash || !user.isActive || !["ADMIN","SUPER_ADMIN"].includes(user.role))
    redirect("/admin/login?error=invalid");
  await startAdminSession(user.id, user.passwordHash);
  redirect("/admin");
}
export async function logout() {
  await endAdminSession();
  redirect("/admin/login");
}

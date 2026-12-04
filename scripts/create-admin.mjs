import { neon } from "@neondatabase/serverless";
import { randomBytes, scryptSync } from "node:crypto";
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const name = process.env.ADMIN_NAME?.trim() || "Store Admin";
if (!process.env.DATABASE_URL || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.length > 255 || !password || password.length < 16 || password.length > 256 || name.length > 160) {
  throw new Error("Set DATABASE_URL, ADMIN_EMAIL and ADMIN_PASSWORD (16–256 characters); optional ADMIN_NAME.");
}
const sql = neon(process.env.DATABASE_URL);
const existing = await sql`select id from users where lower(email)=${email} limit 1`;
if (existing.length) throw new Error("Account already exists; no role or password was changed.");
const salt = randomBytes(16);
const hash = scryptSync(password,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024});
const encoded = ["scrypt",salt.toString("hex"),hash.toString("hex")].join("$");
await sql`insert into users (name,email,password_hash,role,is_active) values (${name},${email},${encoded},'SUPER_ADMIN',true)`;
console.log("Admin created. Remove ADMIN_PASSWORD from your environment.");

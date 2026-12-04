import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

function connect() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not configured.");
  return drizzle({ client: neon(connectionString), schema });
}
let connection: ReturnType<typeof connect> | undefined;
export function getDb() {
  return connection ??= connect();
}
export * from "./schema";

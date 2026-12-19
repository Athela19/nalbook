import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getDatabaseUrl } from "../env";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { __pajakinPool?: Pool };

const dbUrl = new URL(getDatabaseUrl());
const sslMode = dbUrl.searchParams.get("sslmode");
dbUrl.searchParams.delete("sslmode");
const isLoopback = ["localhost", "127.0.0.1", "::1"].includes(dbUrl.hostname);
const useSsl = sslMode ? sslMode !== "disable" : !isLoopback;

export const pool =
  globalForDb.__pajakinPool ??
  new Pool({
    connectionString: dbUrl.toString(),
    max: 10,
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__pajakinPool = pool;
}

export const db = drizzle(pool, { schema });

import "server-only";
import { Pool, type PoolClient, type QueryResultRow } from "pg";

type DbGlobal = typeof globalThis & { __nalbookPool?: Pool };
const globalDb = globalThis as DbGlobal;

function getPool() {
  if (globalDb.__nalbookPool) return globalDb.__nalbookPool;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL belum diisi.");
  }

  const pool = new Pool({ connectionString, max: 10 });
  if (process.env.NODE_ENV !== "production") {
    globalDb.__nalbookPool = pool;
  }
  return pool;
}

export function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
) {
  return getPool().query<T>(text, params);
}

export function getClient() {
  return getPool().connect();
}

export async function withTransaction<T>(handler: (client: PoolClient) => Promise<T>) {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await handler(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

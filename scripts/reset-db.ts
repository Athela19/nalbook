import { existsSync, readFileSync } from "node:fs";
import { sql } from "drizzle-orm";

function loadDotEnv(): void {
  if (!existsSync(".env")) {
    return;
  }
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  }
}

async function main(): Promise<void> {
  loadDotEnv();
  const { db, pool } = await import("../src/server/db/client");

  try {
    const tablesResult = await db.execute<{ tablename: string }>(sql`
      select tablename from pg_tables where schemaname = 'public' order by tablename
    `);
    const tables = tablesResult.rows.map((row) => row.tablename);
    if (tables.length === 0) {
      console.log("Tidak ada tabel publik; reset dilewati");
      return;
    }
    for (const table of tables) {
      const countResult = await db.execute<{ count: number }>(
        sql`select count(*)::int as count from ${sql.identifier(table)}`,
      );
      console.log(`Sebelum reset: ${table} = ${countResult.rows[0].count} baris`);
    }
    const daftar = tables.map((table) => sql.identifier(table));
    await db.execute(
      sql`truncate table ${sql.join(daftar, sql`, `)} restart identity cascade`,
    );
    console.log(`Reset selesai: ${tables.length} tabel dikosongkan`);
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});

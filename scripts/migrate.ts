import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { Pool } from "pg";

try {
  process.loadEnvFile?.(".env");
} catch {
  // .env tidak wajib ada di environment produksi.
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL belum diisi.");
  process.exit(1);
}

const pool = new Pool({ connectionString: databaseUrl });
const migrationsDir = path.join(process.cwd(), "db", "migrations");

async function main() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS _migrations (
        filename text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    const applied = new Set(
      (await client.query<{ filename: string }>("SELECT filename FROM _migrations")).rows.map(
        (row) => row.filename,
      ),
    );

    const files = (await readdir(migrationsDir))
      .filter((file) => file.endsWith(".sql"))
      .sort();

    let count = 0;
    for (const file of files) {
      if (applied.has(file)) {
        console.log(`lewati  ${file}`);
        continue;
      }

      const sql = await readFile(path.join(migrationsDir, file), "utf8");
      console.log(`jalankan ${file}`);
      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query("INSERT INTO _migrations (filename) VALUES ($1)", [file]);
        await client.query("COMMIT");
        count += 1;
      } catch (error) {
        await client.query("ROLLBACK");
        throw new Error(`Migrasi gagal pada ${file}: ${(error as Error).message}`);
      }
    }

    console.log(`Selesai. ${count} migrasi baru diterapkan.`);
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});

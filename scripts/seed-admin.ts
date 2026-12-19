import { existsSync, readFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import { users } from "../src/server/db/schema";
import { hashPassword } from "../src/server/auth/password";
import { MESSAGES } from "../src/lib/messages";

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
    const email = (process.env.SEED_ADMIN_EMAIL ?? "admin@pajakin.local")
      .trim()
      .toLowerCase();
    const name = (process.env.SEED_ADMIN_NAME ?? "admin").trim();
    const password = process.env.SEED_ADMIN_PASSWORD ?? "";

    if (!email) {
      throw new Error(MESSAGES.SEED_EMAIL_REQUIRED);
    }
    if (password.length < 8) {
      throw new Error(MESSAGES.SEED_PASSWORD_REQUIRED);
    }

    const passwordHash = await hashPassword(password);
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    const now = new Date();
    if (existing) {
      await db
        .update(users)
        .set({
          name,
          role: "admin",
          isActive: true,
          passwordHash,
          failedLoginCount: 0,
          lockedUntil: null,
          refreshTokenHash: null,
          refreshTokenPrevHash: null,
          refreshTokenPrevRotatedAt: null,
          refreshTokenExpiresAt: null,
          updatedAt: now,
        })
        .where(eq(users.id, existing.id));
      console.log(`Seed diperbarui: ${email} (${name}, role admin)`);
    } else {
      await db.insert(users).values({
        email,
        name,
        role: "admin",
        isActive: true,
        passwordHash,
      });
      console.log(`Seed dibuat: ${email} (${name}, role admin)`);
    }
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});

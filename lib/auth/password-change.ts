import "server-only";
import { withTransaction } from "@/lib/db";
import { writeAudit } from "@/lib/auth/audit";
import { AuthError } from "@/lib/auth/errors";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

export async function changePassword(input: {
  userId: string;
  currentPassword: string;
  password: string;
  ip?: string | null;
  requestId?: string | null;
}) {
  return withTransaction(async (client) => {
    const result = await client.query<{
      id: string;
      organization_id: string;
      password_hash: string;
    }>(
      `
        SELECT id, organization_id, password_hash
        FROM users
        WHERE id = $1
        FOR UPDATE
      `,
      [input.userId],
    );
    const user = result.rows[0];
    if (!user) {
      throw new AuthError("USER_NOT_FOUND", "Pengguna tidak ditemukan.", 404);
    }

    const validPassword = await verifyPassword(
      user.password_hash,
      input.currentPassword,
    );
    if (!validPassword) {
      throw new AuthError(
        "INVALID_CREDENTIALS",
        "Kata sandi saat ini salah.",
        400,
      );
    }

    const passwordHash = await hashPassword(input.password);
    await client.query(
      `
        UPDATE users
        SET password_hash = $2,
            must_change_password = false
        WHERE id = $1
      `,
      [user.id, passwordHash],
    );

    await writeAudit(
      {
        organizationId: user.organization_id,
        userId: user.id,
        action: "password_changed",
        entityType: "user",
        entityId: user.id,
        ip: input.ip,
        requestId: input.requestId,
      },
      client,
    );
  });
}

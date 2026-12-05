import "server-only";
import type { PoolClient } from "pg";
import { query, withTransaction } from "@/lib/db";
import { writeAudit } from "@/lib/auth/audit";
import { AuthError } from "@/lib/auth/errors";
import { verifyPassword } from "@/lib/auth/password";
import { generateTotpSecret, totpUri, verifyTotp } from "@/lib/auth/totp";
import { signPayload, verifySignedPayload } from "@/lib/auth/token";

const MFA_PERMISSIONS = [
  "user.manage",
  "role.manage",
  "tax.approve",
  "report.approve",
];

type MfaRow = {
  id: string;
  organization_id: string;
  email: string;
  password_hash: string;
  mfa_enabled: boolean;
  mfa_secret: string | null;
};

export function isMfaRequired(permissions: string[]) {
  return permissions.some((permission) => MFA_PERMISSIONS.includes(permission));
}

export function createMfaChallenge(userId: string) {
  return signPayload(
    JSON.stringify({
      userId,
      expiresAt: Date.now() + 5 * 60 * 1000,
    }),
  );
}

export function readMfaChallenge(token: string | undefined) {
  if (!token) return null;

  const payload = verifySignedPayload(token);
  if (!payload) return null;

  try {
    const parsed = JSON.parse(payload) as { userId?: string; expiresAt?: number };
    if (!parsed.userId || !parsed.expiresAt) return null;
    if (parsed.expiresAt <= Date.now()) return null;
    return parsed.userId;
  } catch {
    return null;
  }
}

export async function getMfaState(userId: string, permissions: string[]) {
  const result = await query<{ mfa_enabled: boolean; mfa_secret: string | null; email: string }>(
    "SELECT mfa_enabled, mfa_secret, email FROM users WHERE id = $1",
    [userId],
  );
  const row = result.rows[0];
  return {
    enabled: row?.mfa_enabled ?? false,
    secret: row?.mfa_secret ?? null,
    required: isMfaRequired(permissions),
    otpauthUri:
      row?.mfa_secret && !row.mfa_enabled
        ? totpUri(row.email, row.mfa_secret)
        : null,
  };
}

export async function getMfaChallengeState(token: string | undefined) {
  const userId = readMfaChallenge(token);
  if (!userId) return null;

  const result = await query<{
    email: string;
    status: string;
    mfa_enabled: boolean;
    mfa_secret: string | null;
  }>(
    "SELECT email, status, mfa_enabled, mfa_secret FROM users WHERE id = $1",
    [userId],
  );
  const row = result.rows[0];
  if (!row || row.status !== "active") return null;

  return {
    userId,
    email: row.email,
    enabled: row.mfa_enabled,
    secret: row.mfa_secret,
    otpauthUri: row.mfa_secret ? totpUri(row.email, row.mfa_secret) : null,
  };
}

export async function startMfaSetup(userId: string) {
  return withTransaction(async (client) => {
    const result = await client.query<MfaRow>(
      "SELECT id, organization_id, email, mfa_enabled, mfa_secret FROM users WHERE id = $1 FOR UPDATE",
      [userId],
    );
    const user = result.rows[0];
    if (!user) throw new AuthError("USER_NOT_FOUND", "Pengguna tidak ditemukan.", 404);
    if (user.mfa_enabled) {
      throw new AuthError("MFA_ALREADY_ENABLED", "MFA sudah aktif pada akun Anda.", 400);
    }

    // Pakai secret yang sudah menunggu verifikasi agar halaman dapat dimuat ulang
    // tanpa mengganti kode yang sudah dipindai pengguna.
    if (user.mfa_secret) {
      return { secret: user.mfa_secret, uri: totpUri(user.email, user.mfa_secret) };
    }

    const secret = generateTotpSecret();
    await client.query("UPDATE users SET mfa_secret = $2 WHERE id = $1", [
      userId,
      secret,
    ]);
    await writeAudit(
      {
        organizationId: user.organization_id,
        userId,
        action: "mfa_setup_started",
        entityType: "user",
        entityId: userId,
      },
      client,
    );

    return { secret, uri: totpUri(user.email, secret) };
  });
}

export async function enableMfa(userId: string, code: string) {
  return withTransaction(async (client) => {
    const user = await lockUser(client, userId);
    if (user.mfa_enabled) return;
    if (!user.mfa_secret || !verifyTotp(user.mfa_secret, code)) {
      throw new AuthError(
        "INVALID_MFA_CODE",
        "Kode autentikator salah. Periksa waktu perangkat Anda lalu coba lagi.",
        400,
      );
    }

    await client.query(
      "UPDATE users SET mfa_enabled = true WHERE id = $1",
      [userId],
    );
    await writeAudit(
      {
        organizationId: user.organization_id,
        userId,
        action: "mfa_enabled",
        entityType: "user",
        entityId: userId,
      },
      client,
    );
  });
}

export async function disableMfa(
  userId: string,
  input: { password: string; code: string },
) {
  return withTransaction(async (client) => {
    const user = await lockUser(client, userId);
    if (!user.mfa_enabled || !user.mfa_secret) {
      throw new AuthError("MFA_NOT_ENABLED", "MFA belum aktif pada akun Anda.", 400);
    }

    const validPassword = await verifyPassword(user.password_hash, input.password);
    if (!validPassword) {
      throw new AuthError("INVALID_CREDENTIALS", "Kata sandi salah.", 400);
    }
    if (!verifyTotp(user.mfa_secret, input.code)) {
      throw new AuthError(
        "INVALID_MFA_CODE",
        "Kode autentikator salah. Periksa waktu perangkat Anda lalu coba lagi.",
        400,
      );
    }

    await client.query(
      "UPDATE users SET mfa_enabled = false, mfa_secret = NULL WHERE id = $1",
      [userId],
    );
    await writeAudit(
      {
        organizationId: user.organization_id,
        userId,
        action: "mfa_disabled",
        entityType: "user",
        entityId: userId,
      },
      client,
    );
  });
}

async function lockUser(client: PoolClient, userId: string) {
  const result = await client.query<MfaRow>(
    `
      SELECT id, organization_id, email, password_hash, mfa_enabled, mfa_secret
      FROM users
      WHERE id = $1
      FOR UPDATE
    `,
    [userId],
  );
  const user = result.rows[0];
  if (!user) throw new AuthError("USER_NOT_FOUND", "Pengguna tidak ditemukan.", 404);
  return user;
}

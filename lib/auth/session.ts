import "server-only";
import type { PoolClient } from "pg";
import { getClient, query } from "@/lib/db";
import { countAudit, writeAudit } from "@/lib/auth/audit";
import { AuthError } from "@/lib/auth/errors";
import {
  createMfaChallenge,
  isMfaRequired,
  readMfaChallenge,
} from "@/lib/auth/mfa";
import { verifyPassword } from "@/lib/auth/password";
import {
  decryptSecret,
  encryptSecret,
  isEncryptedSecret,
} from "@/lib/auth/secret";
import { verifyTotp } from "@/lib/auth/totp";
import {
  absoluteTtlDays,
  accessTtlMinutes,
  addDays,
  addMinutes,
  generateToken,
  hashToken,
  refreshTtlDays,
} from "@/lib/auth/token";
import { setMfaChallengeCookie } from "@/lib/auth/cookies";

export type AuthUser = {
  id: string;
  organizationId: string;
  name: string;
  email: string;
  userType: "internal" | "client";
  mustChangePassword: boolean;
  mfaEnabled: boolean;
  mfaRequired: boolean;
  roles: string[];
  permissions: string[];
};

export type SessionTokens = {
  accessToken: string;
  refreshToken: string;
};

type UserRow = {
  id: string;
  organization_id: string;
  name: string;
  email: string;
  password_hash: string;
  user_type: "internal" | "client";
  status: string;
  failed_login_attempts: number;
  locked_until: Date | null;
  must_change_password: boolean;
  mfa_enabled: boolean;
};

type UserWithPermissionsRow = {
  id: string;
  organization_id: string;
  name: string;
  email: string;
  user_type: "internal" | "client";
  must_change_password: boolean;
  mfa_enabled: boolean;
  status: string;
  role: string;
  permissions: unknown;
};

type LoginResult =
  | { mfaRequired: true; challengeToken: string }
  | { mfaRequired: false; tokens: SessionTokens; user: AuthUser };

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const IP_WINDOW_MINUTES = 15;
const IP_MAX_FAILURES = 20;

export async function loadAccess(userId: string, client?: PoolClient) {
  const sql = `
    SELECT r.code AS role, r.permissions, u.mfa_enabled
    FROM users u
    JOIN roles r ON r.id = u.role_id
    WHERE u.id = $1
  `;
  const result = client ? await client.query(sql, [userId]) : await query(sql, [userId]);
  const row = result.rows[0] as
    | { role: string; permissions: unknown; mfa_enabled: boolean }
    | undefined;

  if (!row) {
    return {
      roles: [],
      permissions: [],
      mfaEnabled: false,
      mfaRequired: false,
    };
  }

  const permissions = Array.isArray(row.permissions)
    ? row.permissions.filter((item): item is string => typeof item === "string")
    : [];

  return {
    roles: [row.role],
    permissions,
    mfaEnabled: row.mfa_enabled,
    mfaRequired: isMfaRequired(permissions),
  };
}

async function toAuthUser(row: UserRow, client?: PoolClient): Promise<AuthUser> {
  const access = await loadAccess(row.id, client);
  return {
    id: row.id,
    organizationId: row.organization_id,
    name: row.name,
    email: row.email,
    userType: row.user_type,
    mustChangePassword: row.must_change_password,
    ...access,
  };
}

type IdempotencyInput = {
  keyHash: string;
  payloadHash: string;
};

async function createSession(
  client: PoolClient,
  user: UserRow,
  meta: { ip?: string | null; userAgent?: string | null },
  idempotency?: IdempotencyInput | null,
  mfaVerified = false,
): Promise<SessionTokens> {
  const accessToken = generateToken(32);
  const refreshToken = generateToken(48);
  const absoluteExpiresAt = addDays(absoluteTtlDays());
  const accessExpiresAt = new Date(
    Math.min(addMinutes(accessTtlMinutes()).getTime(), absoluteExpiresAt.getTime()),
  );

  const session = await client.query<{ id: string }>(
    `
      INSERT INTO sessions
        (user_id, access_token_hash, access_expires_at, absolute_expires_at, ip, user_agent, last_seen_at,
         idempotency_key_hash, idempotency_payload_hash, mfa_verified)
      VALUES ($1, $2, $3, $4, $5, $6, now(), $7, $8, $9)
      RETURNING id
    `,
    [
      user.id,
      hashToken(accessToken),
      accessExpiresAt,
      absoluteExpiresAt,
      meta.ip ?? null,
      meta.userAgent ?? null,
      idempotency?.keyHash ?? null,
      idempotency?.payloadHash ?? null,
      mfaVerified,
    ],
  );

  await client.query(
    `
      INSERT INTO refresh_tokens (session_id, token_hash, expires_at)
      VALUES ($1, $2, $3)
    `,
    [session.rows[0].id, hashToken(refreshToken), addDays(refreshTtlDays())],
  );

  return { accessToken, refreshToken };
}

async function rotateSessionTokens(
  client: PoolClient,
  sessionId: string,
  absoluteExpiresAt: Date,
): Promise<SessionTokens> {
  const accessToken = generateToken(32);
  const refreshToken = generateToken(48);
  const accessExpiresAt = new Date(
    Math.min(addMinutes(accessTtlMinutes()).getTime(), absoluteExpiresAt.getTime()),
  );

  await client.query(
    `
      UPDATE sessions
      SET access_token_hash = $2,
          access_expires_at = $3,
          last_seen_at = now()
      WHERE id = $1
    `,
    [sessionId, hashToken(accessToken), accessExpiresAt],
  );
  await client.query(
    `
      INSERT INTO refresh_tokens (session_id, token_hash, expires_at)
      VALUES ($1, $2, $3)
    `,
    [sessionId, hashToken(refreshToken), addDays(refreshTtlDays())],
  );

  return { accessToken, refreshToken };
}

async function tooManyFailures(ip?: string | null) {
  if (!ip) return false;
  const total = await countAudit({
    action: "login_failed",
    ip,
    minutes: IP_WINDOW_MINUTES,
  });
  return total >= IP_MAX_FAILURES;
}

async function getUserWithPermissionsBySessionId(
  client: PoolClient,
  sessionId: string,
): Promise<{
  id: string;
  organizationId: string;
  name: string;
  email: string;
  userType: "internal" | "client";
  mustChangePassword: boolean;
  mfaEnabled: boolean;
  mfaRequired: boolean;
  roles: string[];
  permissions: string[];
} | null> {
  const result = await client.query<UserWithPermissionsRow>(
    `
      SELECT u.id, u.organization_id, u.name, u.email, u.user_type, u.must_change_password,
             u.mfa_enabled, u.status, r.code AS role, r.permissions
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      JOIN roles r ON r.id = u.role_id
      WHERE s.id = $1
        AND u.status = 'active'
      LIMIT 1
    `,
    [sessionId],
  );
  const row = result.rows[0];

  if (!row) return null;

  const permissions = Array.isArray(row.permissions)
    ? row.permissions.filter((item): item is string => typeof item === "string")
    : [];

  return {
    id: row.id,
    organizationId: row.organization_id,
    name: row.name,
    email: row.email,
    userType: row.user_type,
    mustChangePassword: row.must_change_password,
    mfaEnabled: row.mfa_enabled,
    mfaRequired: isMfaRequired(permissions),
    roles: [row.role],
    permissions,
  };
}

export async function login(input: {
  email: string;
  password: string;
  idempotencyKey?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
}): Promise<LoginResult> {
  if (await tooManyFailures(input.ip)) {
    throw new AuthError(
      "RATE_LIMITED",
      "Terlalu banyak percobaan masuk. Coba lagi beberapa saat lagi.",
      429,
    );
  }

  const client = await getClient();
  let finished = false;

  try {
    await client.query("BEGIN");
    const result = await client.query<UserRow>(
      `
        SELECT id, organization_id, name, email, password_hash, user_type, status,
               failed_login_attempts, locked_until, must_change_password, mfa_enabled
        FROM users
        WHERE lower(email) = lower($1)
        LIMIT 1
        FOR UPDATE
      `,
      [input.email],
    );
    const user = result.rows[0];

    if (!user) {
      await client.query("COMMIT");
      finished = true;
      await writeAudit({
        action: "login_failed",
        entityType: "user",
        changes: { reason: "not_found" },
        ip: input.ip,
        requestId: input.requestId,
      });
      throw new AuthError("INVALID_CREDENTIALS", "Email atau kata sandi salah.");
    }

    if (user.locked_until && user.locked_until.getTime() > Date.now()) {
      await client.query("COMMIT");
      finished = true;
      await writeAudit({
        organizationId: user.organization_id,
        userId: user.id,
        action: "login_locked",
        entityType: "user",
        entityId: user.id,
        ip: input.ip,
        requestId: input.requestId,
      });
      throw new AuthError(
        "ACCOUNT_LOCKED",
        "Akun terkunci sementara. Coba lagi dalam beberapa menit.",
        429,
      );
    }

    const valid = await verifyPassword(user.password_hash, input.password);

    if (!valid) {
      const attempts = user.failed_login_attempts + 1;
      const lockedUntil =
        attempts >= MAX_FAILED_ATTEMPTS ? addMinutes(LOCK_MINUTES) : null;

      await client.query(
        `
          UPDATE users
          SET failed_login_attempts = $2,
              locked_until = $3
          WHERE id = $1
        `,
        [user.id, attempts, lockedUntil],
      );
      await writeAudit(
        {
          organizationId: user.organization_id,
          userId: user.id,
          action: attempts >= MAX_FAILED_ATTEMPTS ? "login_locked" : "login_failed",
          entityType: "user",
          entityId: user.id,
          changes: { attempts },
          ip: input.ip,
          requestId: input.requestId,
        },
        client,
      );
      await client.query("COMMIT");
      finished = true;
      throw new AuthError("INVALID_CREDENTIALS", "Email atau kata sandi salah.");
    }

    if (user.status !== "active") {
      await client.query("COMMIT");
      finished = true;
      await writeAudit({
        organizationId: user.organization_id,
        userId: user.id,
        action: "login_failed",
        entityType: "user",
        entityId: user.id,
        changes: { reason: "inactive" },
        ip: input.ip,
        requestId: input.requestId,
      });
      throw new AuthError(
        "ACCOUNT_INACTIVE",
        "Akun Anda tidak aktif. Hubungi admin.",
        403,
      );
    }

    await client.query(
      `
        UPDATE users
        SET failed_login_attempts = 0,
            locked_until = NULL,
            last_login_at = now()
        WHERE id = $1
      `,
      [user.id],
    );

    let idempotency: IdempotencyInput | null = null;
    if (input.idempotencyKey) {
      idempotency = {
        keyHash: hashToken(`login:${input.idempotencyKey}`),
        payloadHash: hashToken(
          JSON.stringify({ email: input.email, password: input.password }),
        ),
      };

      const existing = await client.query<{
        id: string;
        payload_hash: string | null;
      }>(
        `
          SELECT id, idempotency_payload_hash AS payload_hash
          FROM sessions
          WHERE user_id = $1
            AND idempotency_key_hash = $2
          LIMIT 1
        `,
        [user.id, idempotency.keyHash],
      );
      const previous = existing.rows[0];

      if (previous) {
        if (previous.payload_hash !== idempotency.payloadHash) {
          await client.query("ROLLBACK");
          finished = true;
          throw new AuthError(
            "IDEMPOTENCY_CONFLICT",
            "Idempotency-Key sudah dipakai untuk permintaan berbeda.",
            409,
          );
        }

        // Permintaan ulang dengan key dan payload sama tidak boleh membuat
        // sesi duplikat. Sesi lama dicabut lalu key dilepas untuk sesi baru.
        await client.query(
          `
            UPDATE sessions
            SET revoked_at = now(),
                idempotency_key_hash = NULL,
                idempotency_payload_hash = NULL
            WHERE id = $1
          `,
          [previous.id],
        );
      }
    }

    const access = await loadAccess(user.id, client);
    const mfaRequired = access.mfaRequired || user.mfa_enabled;

    if (mfaRequired) {
      const challengeToken = createMfaChallenge(user.id);
      await setMfaChallengeCookie(challengeToken);
      await client.query("COMMIT");
      finished = true;

      return {
        mfaRequired: true,
        challengeToken,
      };
    }

    const tokens = await createSession(client, user, input, idempotency);
    await writeAudit(
      {
        organizationId: user.organization_id,
        userId: user.id,
        action: "login_success",
        entityType: "user",
        entityId: user.id,
        ip: input.ip,
        requestId: input.requestId,
      },
      client,
    );
    const authUser = await toAuthUser(user, client);
    await client.query("COMMIT");
    finished = true;

    return { mfaRequired: false, tokens, user: authUser };
  } catch (error) {
    if (!finished) await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function verifyMfaLogin(input: {
  challengeToken: string;
  code: string;
  ip?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
}): Promise<{ tokens: SessionTokens; user: AuthUser }> {
  const userId = readMfaChallenge(input.challengeToken);
  if (!userId) {
    throw new AuthError(
      "INVALID_MFA_CHALLENGE",
      "Sesi verifikasi tidak valid atau sudah kedaluwarsa. Silakan masuk kembali.",
      401,
    );
  }

  const client = await getClient();
  let finished = false;

  try {
    await client.query("BEGIN");
    const result = await client.query<UserRow & { mfa_secret: string | null }>(
      `
        SELECT id, organization_id, name, email, password_hash, user_type, status,
               failed_login_attempts, locked_until, must_change_password, mfa_enabled, mfa_secret
        FROM users
        WHERE id = $1
        LIMIT 1
        FOR UPDATE
      `,
      [userId],
    );
    const user = result.rows[0];

    if (!user || user.status !== "active") {
      await client.query("ROLLBACK");
      finished = true;
      throw new AuthError(
        "ACCOUNT_INACTIVE",
        "Akun Anda tidak aktif. Hubungi admin.",
        403,
      );
    }

    const secret = user.mfa_secret ? decryptSecret(user.mfa_secret) : null;
    if (!secret) {
      await client.query("ROLLBACK");
      finished = true;
      throw new AuthError(
        "MFA_SETUP_REQUIRED",
        "Pengaturan MFA belum dimulai. Muat ulang halaman verifikasi.",
        400,
      );
    }

    if (!verifyTotp(secret, input.code)) {
      await client.query("ROLLBACK");
      finished = true;
      throw new AuthError(
        "INVALID_MFA_CODE",
        "Kode autentikator salah. Periksa waktu perangkat Anda lalu coba lagi.",
        400,
      );
    }

    if (user.mfa_secret && !isEncryptedSecret(user.mfa_secret)) {
      await client.query("UPDATE users SET mfa_secret = $2 WHERE id = $1", [
        user.id,
        encryptSecret(secret),
      ]);
    }

    if (!user.mfa_enabled) {
      await client.query(
        "UPDATE users SET mfa_enabled = true WHERE id = $1",
        [user.id],
      );
      await writeAudit(
        {
          organizationId: user.organization_id,
          userId: user.id,
          action: "mfa_enabled",
          entityType: "user",
          entityId: user.id,
          ip: input.ip,
          requestId: input.requestId,
        },
        client,
      );
    }

    const tokens = await createSession(client, user, input, null, true);
    await writeAudit(
      {
        organizationId: user.organization_id,
        userId: user.id,
        action: "mfa_login_success",
        entityType: "user",
        entityId: user.id,
        ip: input.ip,
        requestId: input.requestId,
      },
      client,
    );
    const authUser = await toAuthUser(user, client);
    await client.query("COMMIT");
    finished = true;

    return { tokens, user: authUser };
  } catch (error) {
    if (!finished) await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function getSessionUser(accessToken: string): Promise<AuthUser | null> {
  const result = await query<{
    id: string;
    organization_id: string;
    name: string;
    email: string;
    user_type: "internal" | "client";
    must_change_password: boolean;
  }>(
    `
      SELECT u.id, u.organization_id, u.name, u.email, u.user_type, u.must_change_password
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.access_token_hash = $1
        AND s.revoked_at IS NULL
        AND s.access_expires_at > now()
        AND s.absolute_expires_at > now()
        AND u.status = 'active'
      LIMIT 1
    `,
    [hashToken(accessToken)],
  );

  const row = result.rows[0];
  if (!row) return null;

  const access = await loadAccess(row.id);

  return {
    id: row.id,
    organizationId: row.organization_id,
    name: row.name,
    email: row.email,
    userType: row.user_type,
    mustChangePassword: row.must_change_password,
    ...access,
  };
}

export async function logout(input: {
  accessToken?: string | null;
  refreshToken?: string | null;
  ip?: string | null;
  requestId?: string | null;
}) {
  const accessHash = input.accessToken ? hashToken(input.accessToken) : null;
  const refreshHash = input.refreshToken ? hashToken(input.refreshToken) : null;

  const result = await query<{ id: string; user_id: string; organization_id: string }>(
    `
      UPDATE sessions s
      FROM users u
      WHERE s.user_id = u.id
        AND s.revoked_at IS NULL
        AND (
          s.access_token_hash = $1
          OR EXISTS (
            SELECT 1 FROM refresh_tokens rt
            WHERE rt.session_id = s.id AND rt.token_hash = $2
          )
        )
      RETURNING s.id, s.user_id, u.organization_id
    `,
    [accessHash, refreshHash],
  );

  const row = result.rows[0];
  if (row) {
    await writeAudit({
      organizationId: row.organization_id,
      userId: row.user_id,
      action: "logout",
      entityType: "session",
      entityId: row.id,
      ip: input.ip,
      requestId: input.requestId,
    });
  }
}

export async function refreshSession(input: {
  refreshToken: string;
  ip?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
}): Promise<LoginResult> {
  const client = await getClient();
  let finished = false;

  try {
    await client.query("BEGIN");

    // Find the refresh token and its session
    const tokenResult = await client.query<{
      id: string;
      session_id: string;
      token_hash: string;
      expires_at: Date;
    }>(
      `
        SELECT rt.id, rt.session_id, rt.token_hash, rt.expires_at
        FROM refresh_tokens rt
        WHERE rt.token_hash = $1
          AND rt.expires_at > now()
      `,
      [hashToken(input.refreshToken)],
    );

    const tokenRow = tokenResult.rows[0];
    if (!tokenRow) {
      await client.query("ROLLBACK");
      finished = true;
      throw new AuthError("INVALID_TOKEN", "Refresh token tidak valid atau telah expired.", 401);
    }

    // Check if the session is still valid
    const sessionResult = await client.query<{
      id: string;
      user_id: string;
      organization_id: string;
      revoked_at: Date | null;
      absolute_expires_at: Date;
      mfa_verified: boolean;
    }>(
      `
        SELECT s.id, s.user_id, s.organization_id, s.revoked_at, s.absolute_expires_at,
               s.mfa_verified
        FROM sessions s
        WHERE s.id = $1
      `,
      [tokenRow.session_id],
    );

    const sessionRow = sessionResult.rows[0];
    if (!sessionRow) {
      await client.query("ROLLBACK");
      finished = true;
      throw new AuthError("SESSION_NOT_FOUND", "Sesi tidak ditemukan.", 404);
    }

    if (sessionRow.revoked_at !== null) {
      await client.query("ROLLBACK");
      finished = true;
      throw new AuthError("SESSION_REVOKED", "Sesi telah dicabut.", 401);
    }

    // Get user with permissions
    const user = await getUserWithPermissionsBySessionId(client, tokenRow.session_id);
    if (!user) {
      await client.query("ROLLBACK");
      finished = true;
      throw new AuthError("SESSION_NOT_FOUND", "Data pengguna tidak ditemukan.", 404);
    }

    // Sesi yang dibuat lewat verifikasi MFA tidak perlu ditantang ulang pada
    // setiap rotasi token. Tantangan hanya muncul bila MFA baru diaktifkan atau
    // peran pengguna baru mewajibkan MFA.
    const needsMfa = user.mfaEnabled
      ? !sessionRow.mfa_verified
      : user.mfaRequired;

    if (needsMfa) {
      // Buang refresh token lama dan cabut sesinya agar tidak menumpuk saat
      // pengguna menyelesaikan verifikasi MFA.
      await client.query("UPDATE refresh_tokens SET used_at = now() WHERE id = $1", [
        tokenRow.id,
      ]);
      await client.query(
        "UPDATE sessions SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL",
        [tokenRow.session_id],
      );

      const challengeToken = createMfaChallenge(user.id);
      await setMfaChallengeCookie(challengeToken);
      await client.query("COMMIT");
      finished = true;

      return { mfaRequired: true, challengeToken };
    }

    // Mark the old refresh token as used
    await client.query(
      "UPDATE refresh_tokens SET used_at = now() WHERE id = $1",
      [tokenRow.id],
    );

    // Rotate tokens (new access + new refresh)
    const tokens = await rotateSessionTokens(
      client,
      tokenRow.session_id,
      sessionRow.absolute_expires_at,
    );

    await writeAudit(
      {
        organizationId: user.organizationId,
        userId: user.id,
        action: "token_refresh",
        entityType: "session",
        entityId: tokenRow.session_id,
        ip: input.ip,
        requestId: input.requestId,
      },
      client,
    );

    await client.query("COMMIT");
    finished = true;

    return {
      mfaRequired: false,
      tokens,
      user: {
        id: user.id,
        organizationId: user.organizationId,
        name: user.name,
        email: user.email,
        userType: user.userType,
        mustChangePassword: user.mustChangePassword,
        mfaEnabled: user.mfaEnabled,
        mfaRequired: user.mfaRequired,
        roles: user.roles,
        permissions: user.permissions,
      },
    };
  } catch (error) {
    if (!finished) await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function revokeUserSessions(userId: string, client?: PoolClient) {
  const sql =
    "UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL";
  return client ? client.query(sql, [userId]) : query(sql, [userId]);
}
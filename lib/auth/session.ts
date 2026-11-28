import "server-only";
import type { PoolClient } from "pg";
import { getClient, query } from "@/lib/db";
import { writeAudit } from "@/lib/auth/audit";
import { AuthError } from "@/lib/auth/errors";
import { verifyPassword } from "@/lib/auth/password";
import {
  absoluteTtlDays,
  accessTtlMinutes,
  addDays,
  addMinutes,
  generateToken,
  hashToken,
  refreshTtlDays,
} from "@/lib/auth/token";

export type AuthUser = {
  id: string;
  organizationId: string;
  name: string;
  email: string;
  userType: "internal" | "client";
  mustChangePassword: boolean;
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
};

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const IP_WINDOW_MINUTES = 15;
const IP_MAX_FAILURES = 20;

export async function loadAccess(userId: string, client?: PoolClient) {
  const sql = `
    SELECT r.code AS role, p.code AS permission
    FROM user_roles ur
    JOIN roles r ON r.id = ur.role_id
    LEFT JOIN role_permissions rp ON rp.role_id = r.id
    LEFT JOIN permissions p ON p.id = rp.permission_id
    WHERE ur.user_id = $1
  `;
  const result = client ? await client.query(sql, [userId]) : await query(sql, [userId]);

  const roles = new Set<string>();
  const permissions = new Set<string>();
  for (const row of result.rows as { role: string; permission: string | null }[]) {
    roles.add(row.role);
    if (row.permission) permissions.add(row.permission);
  }
  return { roles: [...roles], permissions: [...permissions] };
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

async function createSession(
  client: PoolClient,
  user: UserRow,
  meta: { ip?: string | null; userAgent?: string | null },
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
        (user_id, access_token_hash, access_expires_at, absolute_expires_at, ip, user_agent, last_seen_at)
      VALUES ($1, $2, $3, $4, $5, $6, now())
      RETURNING id
    `,
    [
      user.id,
      hashToken(accessToken),
      accessExpiresAt,
      absoluteExpiresAt,
      meta.ip ?? null,
      meta.userAgent ?? null,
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

async function tooManyFailures(ip?: string | null) {
  if (!ip) return false;
  const result = await query<{ total: number }>(
    `
      SELECT count(*)::int AS total
      FROM audit_logs
      WHERE action = 'login_failed'
        AND ip = $1
        AND created_at > now() - ($2 || ' minutes')::interval
    `,
    [ip, IP_WINDOW_MINUTES],
  );
  return result.rows[0].total >= IP_MAX_FAILURES;
}

export async function login(input: {
  email: string;
  password: string;
  ip?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
}) {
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
               failed_login_attempts, locked_until, must_change_password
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
        "Akun Anda tidak aktif. Hubungi administrator.",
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

    const tokens = await createSession(client, user, input);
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

    return { tokens, user: authUser };
  } catch (error) {
    if (!finished) await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

type RefreshRow = {
  id: string;
  session_id: string;
  used_at: Date | null;
  expires_at: Date;
  revoked_at: Date | null;
  absolute_expires_at: Date;
  user_id: string;
  organization_id: string;
  name: string;
  email: string;
  user_type: "internal" | "client";
  status: string;
  must_change_password: boolean;
};

export async function refreshSession(input: {
  refreshToken: string;
  ip?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
}) {
  const client = await getClient();
  let finished = false;

  try {
    await client.query("BEGIN");
    const result = await client.query<RefreshRow>(
      `
        SELECT rt.id, rt.session_id, rt.used_at, rt.expires_at,
               s.revoked_at, s.absolute_expires_at,
               u.id AS user_id, u.organization_id, u.name, u.email, u.user_type,
               u.status, u.must_change_password
        FROM refresh_tokens rt
        JOIN sessions s ON s.id = rt.session_id
        JOIN users u ON u.id = s.user_id
        WHERE rt.token_hash = $1
        LIMIT 1
        FOR UPDATE OF rt, s
      `,
      [hashToken(input.refreshToken)],
    );
    const row = result.rows[0];

    if (!row) {
      await client.query("COMMIT");
      finished = true;
      throw new AuthError("INVALID_REFRESH_TOKEN", "Sesi tidak valid. Silakan masuk kembali.");
    }

    if (row.used_at || row.revoked_at) {
      await client.query(
        "UPDATE sessions SET revoked_at = COALESCE(revoked_at, now()) WHERE id = $1",
        [row.session_id],
      );
      await writeAudit(
        {
          organizationId: row.organization_id,
          userId: row.user_id,
          action: "refresh_reuse_detected",
          entityType: "session",
          entityId: row.session_id,
          ip: input.ip,
          requestId: input.requestId,
        },
        client,
      );
      await client.query("COMMIT");
      finished = true;
      throw new AuthError("INVALID_REFRESH_TOKEN", "Sesi tidak valid. Silakan masuk kembali.");
    }

    if (row.expires_at.getTime() <= Date.now() || row.absolute_expires_at.getTime() <= Date.now()) {
      await client.query("UPDATE sessions SET revoked_at = now() WHERE id = $1", [
        row.session_id,
      ]);
      await client.query("COMMIT");
      finished = true;
      throw new AuthError("SESSION_EXPIRED", "Sesi sudah berakhir. Silakan masuk kembali.");
    }

    if (row.status !== "active") {
      await client.query("UPDATE sessions SET revoked_at = now() WHERE id = $1", [
        row.session_id,
      ]);
      await client.query("COMMIT");
      finished = true;
      throw new AuthError("ACCOUNT_INACTIVE", "Akun Anda tidak aktif. Hubungi administrator.", 403);
    }

    const accessToken = generateToken(32);
    const refreshToken = generateToken(48);
    const accessExpiresAt = new Date(
      Math.min(addMinutes(accessTtlMinutes()).getTime(), row.absolute_expires_at.getTime()),
    );

    const inserted = await client.query<{ id: string }>(
      `
        INSERT INTO refresh_tokens (session_id, token_hash, expires_at)
        VALUES ($1, $2, $3)
        RETURNING id
      `,
      [row.session_id, hashToken(refreshToken), addDays(refreshTtlDays())],
    );

    await client.query(
      `
        UPDATE refresh_tokens
        SET used_at = now(), replaced_by_id = $2
        WHERE id = $1
      `,
      [row.id, inserted.rows[0].id],
    );

    await client.query(
      `
        UPDATE sessions
        SET access_token_hash = $2,
            access_expires_at = $3,
            last_seen_at = now()
        WHERE id = $1
      `,
      [row.session_id, hashToken(accessToken), accessExpiresAt],
    );

    await writeAudit(
      {
        organizationId: row.organization_id,
        userId: row.user_id,
        action: "token_refresh",
        entityType: "session",
        entityId: row.session_id,
        ip: input.ip,
        requestId: input.requestId,
      },
      client,
    );

    const authUser = await toAuthUser(
      {
        id: row.user_id,
        organization_id: row.organization_id,
        name: row.name,
        email: row.email,
        password_hash: "",
        user_type: row.user_type,
        status: row.status,
        failed_login_attempts: 0,
        locked_until: null,
        must_change_password: row.must_change_password,
      },
      client,
    );

    await client.query("COMMIT");
    finished = true;

    return {
      tokens: { accessToken, refreshToken },
      user: authUser,
    };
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
      SET revoked_at = COALESCE(s.revoked_at, now())
      FROM users u
      WHERE s.user_id = u.id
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

export async function revokeUserSessions(userId: string) {
  await query(
    "UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL",
    [userId],
  );
}

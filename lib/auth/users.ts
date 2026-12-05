import "server-only";
import { writeAudit } from "@/lib/auth/audit";
import { AuthError } from "@/lib/auth/errors";
import { hashPassword } from "@/lib/auth/password";
import { query, withTransaction } from "@/lib/db";

export type ManagedUserStatus = "active" | "inactive" | "locked";

export type ManagedUser = {
  id: string;
  name: string;
  email: string;
  status: ManagedUserStatus;
  roleId: string | null;
  roleName: string | null;
  roleCode: string | null;
  lastLoginAt: Date | null;
  createdAt: Date;
};

type ManagedUserRow = {
  id: string;
  name: string;
  email: string;
  status: ManagedUserStatus;
  role_id: string | null;
  role_name: string | null;
  role_code: string | null;
  last_login_at: Date | null;
  created_at: Date;
};

type Actor = {
  userId: string;
  organizationId: string;
  ip?: string | null;
  requestId?: string | null;
};

function toManagedUser(row: ManagedUserRow): ManagedUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    status: row.status,
    roleId: row.role_id,
    roleName: row.role_name,
    roleCode: row.role_code,
    lastLoginAt: row.last_login_at,
    createdAt: row.created_at,
  };
}

export async function listUsers(organizationId: string): Promise<ManagedUser[]> {
  const result = await query<ManagedUserRow>(
    `
      SELECT u.id, u.name, u.email, u.status, u.role_id,
             r.name AS role_name, r.code AS role_code,
             u.last_login_at, u.created_at
      FROM users u
      LEFT JOIN roles r ON r.id = u.role_id
      WHERE u.organization_id = $1
        AND u.user_type = 'internal'
      ORDER BY u.name
    `,
    [organizationId],
  );

  return result.rows.map(toManagedUser);
}

export async function getUser(
  organizationId: string,
  id: string,
): Promise<ManagedUser | null> {
  const result = await query<ManagedUserRow>(
    `
      SELECT u.id, u.name, u.email, u.status, u.role_id,
             r.name AS role_name, r.code AS role_code,
             u.last_login_at, u.created_at
      FROM users u
      LEFT JOIN roles r ON r.id = u.role_id
      WHERE u.id = $1
        AND u.organization_id = $2
        AND u.user_type = 'internal'
      LIMIT 1
    `,
    [id, organizationId],
  );

  const row = result.rows[0];
  return row ? toManagedUser(row) : null;
}

export async function createUser(input: {
  organizationId: string;
  name: string;
  email: string;
  password: string;
  roleId: string;
  actor: Actor;
}): Promise<string> {
  return withTransaction(async (client) => {
    const duplicate = await client.query(
      `
        SELECT 1 FROM users
        WHERE organization_id = $1
          AND lower(email) = lower($2)
      `,
      [input.organizationId, input.email],
    );
    if (duplicate.rowCount) {
      throw new AuthError(
        "EMAIL_TAKEN",
        "Email sudah dipakai pengguna lain. Gunakan email berbeda.",
        400,
      );
    }

    const role = await client.query("SELECT 1 FROM roles WHERE id = $1", [
      input.roleId,
    ]);
    if (!role.rowCount) {
      throw new AuthError("ROLE_NOT_FOUND", "Peran tidak ditemukan.", 404);
    }

    const passwordHash = await hashPassword(input.password);
    const inserted = await client.query<{ id: string }>(
      `
        INSERT INTO users
          (organization_id, name, email, password_hash, user_type, status, role_id, must_change_password)
        VALUES ($1, $2, $3, $4, 'internal', 'active', $5, true)
        RETURNING id
      `,
      [
        input.organizationId,
        input.name,
        input.email,
        passwordHash,
        input.roleId,
      ],
    );

    await writeAudit(
      {
        organizationId: input.actor.organizationId,
        userId: input.actor.userId,
        action: "user_created",
        entityType: "user",
        entityId: inserted.rows[0].id,
        changes: {
          name: input.name,
          email: input.email,
          roleId: input.roleId,
        },
        ip: input.actor.ip,
        requestId: input.actor.requestId,
      },
      client,
    );

    return inserted.rows[0].id;
  });
}

export async function updateUser(input: {
  organizationId: string;
  id: string;
  name: string;
  email: string;
  roleId: string;
  actor: Actor;
}) {
  return withTransaction(async (client) => {
    const current = await client.query<{
      id: string;
      name: string;
      email: string;
      role_id: string | null;
    }>(
      `
        SELECT id, name, email, role_id
        FROM users
        WHERE id = $1
          AND organization_id = $2
          AND user_type = 'internal'
        FOR UPDATE
      `,
      [input.id, input.organizationId],
    );
    const user = current.rows[0];
    if (!user) {
      throw new AuthError("USER_NOT_FOUND", "Pengguna tidak ditemukan.", 404);
    }

    if (user.email.toLowerCase() !== input.email.toLowerCase()) {
      const duplicate = await client.query(
        `
          SELECT 1 FROM users
          WHERE organization_id = $1
            AND lower(email) = lower($2)
            AND id <> $3
        `,
        [input.organizationId, input.email, input.id],
      );
      if (duplicate.rowCount) {
        throw new AuthError(
          "EMAIL_TAKEN",
          "Email sudah dipakai pengguna lain. Gunakan email berbeda.",
          400,
        );
      }
    }

    const role = await client.query("SELECT 1 FROM roles WHERE id = $1", [
      input.roleId,
    ]);
    if (!role.rowCount) {
      throw new AuthError("ROLE_NOT_FOUND", "Peran tidak ditemukan.", 404);
    }

    await client.query(
      `
        UPDATE users
        SET name = $2,
            email = $3,
            role_id = $4,
            updated_at = now()
        WHERE id = $1
      `,
      [input.id, input.name, input.email, input.roleId],
    );

    await writeAudit(
      {
        organizationId: input.actor.organizationId,
        userId: input.actor.userId,
        action: "user_updated",
        entityType: "user",
        entityId: input.id,
        changes: {
          before: {
            name: user.name,
            email: user.email,
            roleId: user.role_id,
          },
          after: {
            name: input.name,
            email: input.email,
            roleId: input.roleId,
          },
        },
        ip: input.actor.ip,
        requestId: input.actor.requestId,
      },
      client,
    );
  });
}

export async function setUserStatus(input: {
  organizationId: string;
  id: string;
  status: "active" | "inactive";
  actor: Actor;
}) {
  return withTransaction(async (client) => {
    const current = await client.query<{ id: string; status: ManagedUserStatus }>(
      `
        SELECT id, status
        FROM users
        WHERE id = $1
          AND organization_id = $2
          AND user_type = 'internal'
        FOR UPDATE
      `,
      [input.id, input.organizationId],
    );
    const user = current.rows[0];
    if (!user) {
      throw new AuthError("USER_NOT_FOUND", "Pengguna tidak ditemukan.", 404);
    }

    if (user.id === input.actor.userId && input.status === "inactive") {
      throw new AuthError(
        "CANNOT_DEACTIVATE_SELF",
        "Anda tidak dapat menonaktifkan akun sendiri.",
        400,
      );
    }

    await client.query(
      `
        UPDATE users
        SET status = $2,
            updated_at = now()
        WHERE id = $1
      `,
      [input.id, input.status],
    );

    if (input.status === "inactive") {
      await client.query(
        `
          UPDATE sessions
          SET revoked_at = now()
          WHERE user_id = $1
            AND revoked_at IS NULL
        `,
        [input.id],
      );
    }

    await writeAudit(
      {
        organizationId: input.actor.organizationId,
        userId: input.actor.userId,
        action: "user_status_changed",
        entityType: "user",
        entityId: input.id,
        changes: {
          before: user.status,
          after: input.status,
        },
        ip: input.actor.ip,
        requestId: input.actor.requestId,
      },
      client,
    );
  });
}

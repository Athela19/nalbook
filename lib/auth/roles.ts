import "server-only";
import { PERMISSION_CODES } from "@/lib/auth/permissions";
import { writeAudit } from "@/lib/auth/audit";
import { AuthError } from "@/lib/auth/errors";
import { query, withTransaction } from "@/lib/db";

export type Role = {
  id: string;
  code: string;
  name: string;
  permissions: string[];
  userCount: number;
};

type RoleRow = {
  id: string;
  code: string;
  name: string;
  permissions: unknown;
  user_count: number;
};

type Actor = {
  userId: string;
  organizationId: string;
  ip?: string | null;
  requestId?: string | null;
};

function toRole(row: RoleRow): Role {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    permissions: Array.isArray(row.permissions)
      ? row.permissions.filter((item): item is string => typeof item === "string")
      : [],
    userCount: row.user_count,
  };
}

export async function listRoles(): Promise<Role[]> {
  const result = await query<RoleRow>(`
    SELECT r.id, r.code, r.name, r.permissions,
           (SELECT count(*)::int FROM users u WHERE u.role_id = r.id) AS user_count
    FROM roles r
    ORDER BY r.name
  `);
  return result.rows.map(toRole);
}

export async function getRole(id: string): Promise<Role | null> {
  const result = await query<RoleRow>(
    `
      SELECT r.id, r.code, r.name, r.permissions,
             (SELECT count(*)::int FROM users u WHERE u.role_id = r.id) AS user_count
      FROM roles r
      WHERE r.id = $1
    `,
    [id],
  );
  const row = result.rows[0];
  return row ? toRole(row) : null;
}

export async function createRole(input: {
  code: string;
  name: string;
  permissions: string[];
  actor: Actor;
}) {
  return withTransaction(async (client) => {
    const existing = await client.query("SELECT 1 FROM roles WHERE code = $1", [
      input.code,
    ]);
    if (existing.rowCount) {
      throw new AuthError("ROLE_CODE_TAKEN", "Kode peran sudah dipakai.", 400);
    }

    const inserted = await client.query<{ id: string }>(
      `
        INSERT INTO roles (code, name, permissions)
        VALUES ($1, $2, $3::jsonb)
        RETURNING id
      `,
      [input.code, input.name, JSON.stringify(input.permissions)],
    );

    await writeAudit(
      {
        organizationId: input.actor.organizationId,
        userId: input.actor.userId,
        action: "role_created",
        entityType: "role",
        entityId: inserted.rows[0].id,
        changes: {
          code: input.code,
          name: input.name,
          permissions: input.permissions,
        },
        ip: input.actor.ip,
        requestId: input.actor.requestId,
      },
      client,
    );

    return inserted.rows[0].id;
  });
}

export async function updateRole(
  id: string,
  input: { name: string; permissions: string[]; actor: Actor },
) {
  return withTransaction(async (client) => {
    const current = await client.query<{ code: string }>(
      "SELECT code FROM roles WHERE id = $1 FOR UPDATE",
      [id],
    );
    const role = current.rows[0];
    if (!role) {
      throw new AuthError("ROLE_NOT_FOUND", "Peran tidak ditemukan.", 404);
    }

    // Super Admin selalu memegang seluruh izin agar tidak terkunci dari sistem.
    const permissions =
      role.code === "super_admin" ? [...PERMISSION_CODES] : input.permissions;

    await client.query(
      "UPDATE roles SET name = $2, permissions = $3::jsonb WHERE id = $1",
      [id, input.name, JSON.stringify(permissions)],
    );

    await writeAudit(
      {
        organizationId: input.actor.organizationId,
        userId: input.actor.userId,
        action: "role_updated",
        entityType: "role",
        entityId: id,
        changes: { code: role.code, name: input.name, permissions },
        ip: input.actor.ip,
        requestId: input.actor.requestId,
      },
      client,
    );
  });
}

export async function deleteRole(id: string, actor: Actor) {
  return withTransaction(async (client) => {
    const current = await client.query<{ code: string }>(
      "SELECT code FROM roles WHERE id = $1 FOR UPDATE",
      [id],
    );
    const role = current.rows[0];
    if (!role) {
      throw new AuthError("ROLE_NOT_FOUND", "Peran tidak ditemukan.", 404);
    }
    if (role.code === "super_admin") {
      throw new AuthError(
        "ROLE_PROTECTED",
        "Peran Super Admin tidak dapat dihapus.",
        400,
      );
    }

    const users = await client.query<{ total: number }>(
      "SELECT count(*)::int AS total FROM users WHERE role_id = $1",
      [id],
    );
    const total = users.rows[0].total;
    if (total > 0) {
      throw new AuthError(
        "ROLE_IN_USE",
        `Peran masih dipakai oleh ${total} pengguna. Pindahkan pengguna ke peran lain terlebih dahulu.`,
        400,
      );
    }

    await client.query("DELETE FROM roles WHERE id = $1", [id]);

    await writeAudit(
      {
        organizationId: actor.organizationId,
        userId: actor.userId,
        action: "role_deleted",
        entityType: "role",
        entityId: id,
        changes: { code: role.code },
        ip: actor.ip,
        requestId: actor.requestId,
      },
      client,
    );
  });
}

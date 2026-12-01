import "server-only";
import { query } from "@/lib/db";
import { AuthError } from "@/lib/auth/errors";
import { writeAudit } from "@/lib/auth/audit";
import type { AssignClientInput } from "@/lib/validators/assignment";
import type { Actor } from "./companies";

export type Assignment = {
  id: string;
  client_id: string;
  user: { id: string; name: string; email: string };
  access_scope: unknown;
  created_at: string;
};

export type AssignableUser = {
  id: string;
  name: string;
  email: string;
  role: string | null;
};

export async function listAssignments(clientId: string): Promise<Assignment[]> {
  const result = await query<{
    id: string;
    client_id: string;
    user_id: string;
    name: string;
    email: string;
    access_scope: unknown;
    created_at: string;
  }>(
    `
      SELECT ca.id, ca.client_id, ca.user_id, ca.access_scope, ca.created_at,
             u.name, u.email
      FROM client_assignments ca
      JOIN users u ON u.id = ca.user_id
      WHERE ca.client_id = $1
      ORDER BY u.name
    `,
    [clientId],
  );

  return result.rows.map((row) => ({
    id: row.id,
    client_id: row.client_id,
    user: { id: row.user_id, name: row.name, email: row.email },
    access_scope: row.access_scope,
    created_at: row.created_at,
  }));
}

export async function listAssignableUsers(organizationId: string): Promise<AssignableUser[]> {
  const result = await query<AssignableUser>(
    `
      SELECT u.id, u.name, u.email, r.code AS role
      FROM users u
      LEFT JOIN roles r ON r.id = u.role_id
      WHERE u.organization_id = $1
        AND u.user_type = 'internal'
        AND u.status = 'active'
      ORDER BY u.name
    `,
    [organizationId],
  );

  return result.rows;
}

async function findClient(clientId: string, organizationId: string) {
  const result = await query<{ id: string }>(
    `SELECT id FROM clients WHERE id = $1 AND organization_id = $2`,
    [clientId, organizationId],
  );

  if (result.rows.length === 0) {
    throw new AuthError("NOT_FOUND", "Klien tidak ditemukan.", 404);
  }
}

export async function assignClient(
  actor: Actor,
  clientId: string,
  input: AssignClientInput,
): Promise<Assignment> {
  await findClient(clientId, actor.organizationId);

  const user = await query<{ id: string; name: string; email: string }>(
    `
      SELECT id, name, email FROM users
      WHERE id = $1 AND organization_id = $2
        AND user_type = 'internal' AND status = 'active'
    `,
    [input.user_id, actor.organizationId],
  );

  const target = user.rows[0];
  if (!target) {
    throw new AuthError(
      "VALIDATION_ERROR",
      "Pengguna tidak ditemukan atau tidak aktif di organisasi ini.",
      400,
    );
  }

  const existing = await query(
    `SELECT 1 FROM client_assignments WHERE client_id = $1 AND user_id = $2`,
    [clientId, input.user_id],
  );
  if (existing.rowCount) {
    throw new AuthError("CONFLICT", "Pengguna sudah ditugaskan pada klien ini.", 409);
  }

  const result = await query<{ id: string; access_scope: unknown; created_at: string }>(
    `
      INSERT INTO client_assignments (client_id, user_id, access_scope)
      VALUES ($1, $2, $3)
      RETURNING id, access_scope, created_at
    `,
    [clientId, input.user_id, input.access_scope ?? null],
  );

  await query(
    `UPDATE clients SET assigned_consultant_id = COALESCE(assigned_consultant_id, $2) WHERE id = $1`,
    [clientId, input.user_id],
  );

  const row = result.rows[0];
  await writeAudit({
    organizationId: actor.organizationId,
    userId: actor.userId,
    action: "client_assignment_created",
    entityType: "client_assignment",
    entityId: row.id,
    after: { client_id: clientId, user_id: input.user_id },
    ip: actor.ip,
    requestId: actor.requestId,
  });

  return {
    id: row.id,
    client_id: clientId,
    user: target,
    access_scope: row.access_scope,
    created_at: row.created_at,
  };
}

export async function removeAssignment(
  actor: Actor,
  clientId: string,
  assignmentId: string,
): Promise<void> {
  await findClient(clientId, actor.organizationId);

  const result = await query<{ user_id: string }>(
    `DELETE FROM client_assignments WHERE id = $1 AND client_id = $2 RETURNING user_id`,
    [assignmentId, clientId],
  );

  const row = result.rows[0];
  if (!row) throw new AuthError("NOT_FOUND", "Penugasan tidak ditemukan.", 404);

  await writeAudit({
    organizationId: actor.organizationId,
    userId: actor.userId,
    action: "client_assignment_removed",
    entityType: "client_assignment",
    entityId: assignmentId,
    before: { client_id: clientId, user_id: row.user_id },
    ip: actor.ip,
    requestId: actor.requestId,
  });
}

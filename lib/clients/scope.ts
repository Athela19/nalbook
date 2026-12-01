import "server-only";
import { query } from "@/lib/db";
import { AuthError } from "@/lib/auth/errors";

const PERMISSION_SCOPE_ALL = "client.scope.all";

export async function hasOrganizationScope(userPermissions: string[]): Promise<boolean> {
  return userPermissions.includes(PERMISSION_SCOPE_ALL);
}

export async function getAllowedClientIds(userId: string, userPermissions: string[]): Promise<string[] | null> {
  if (await hasOrganizationScope(userPermissions)) {
    return null;
  }

  const result = await query<{ client_id: string }>(
    `SELECT client_id FROM client_assignments WHERE user_id = $1`,
    [userId]
  );

  return result.rows.map((row) => row.client_id);
}

export async function assertClientAccess(
  userId: string,
  organizationId: string,
  clientId: string,
  userPermissions: string[],
): Promise<void> {
  const clientRes = await query<{ id: string }>(
    `SELECT id FROM clients WHERE id = $1 AND organization_id = $2 AND status = 'active'`,
    [clientId, organizationId]
  );

  if (clientRes.rows.length === 0) {
    throw new AuthError("NOT_FOUND", "Klien tidak ditemukan.", 404);
  }

  if (await hasOrganizationScope(userPermissions)) {
    return;
  }

  const assignRes = await query<{ id: string }>(
    `SELECT id FROM client_assignments WHERE client_id = $1 AND user_id = $2`,
    [clientId, userId]
  );

  if (assignRes.rows.length === 0) {
    throw new AuthError("FORBIDDEN", "Anda tidak memiliki akses ke klien ini.", 403);
  }
}

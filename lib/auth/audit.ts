import "server-only";
import type { PoolClient } from "pg";
import { query } from "@/lib/db";

export type AuditInput = {
  organizationId?: string | null;
  userId?: string | null;
  action: string;
  entityType?: string;
  entityId?: string;
  changes?: Record<string, unknown>;
  ip?: string | null;
  requestId?: string | null;
};

export function writeAudit(input: AuditInput, client?: PoolClient) {
  const sql = `
    INSERT INTO audit_logs
      (organization_id, user_id, action, entity_type, entity_id, changes, ip, request_id)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
  `;
  const params = [
    input.organizationId ?? null,
    input.userId ?? null,
    input.action,
    input.entityType ?? null,
    input.entityId ?? null,
    input.changes ? JSON.stringify(input.changes) : null,
    input.ip ?? null,
    input.requestId ?? null,
  ];

  return client ? client.query(sql, params) : query(sql, params);
}

export async function countAudit(
  input: {
    action: string;
    minutes: number;
    ip?: string | null;
    userId?: string | null;
  },
  client?: PoolClient,
) {
  const sql = `
    SELECT count(*)::int AS total
    FROM audit_logs
    WHERE action = $1
      AND created_at > now() - ($2 || ' minutes')::interval
      AND ($3::inet IS NULL OR ip = $3)
      AND ($4::uuid IS NULL OR user_id = $4)
  `;
  const params = [
    input.action,
    input.minutes,
    input.ip ?? null,
    input.userId ?? null,
  ];
  const result = client
    ? await client.query<{ total: number }>(sql, params)
    : await query<{ total: number }>(sql, params);
  return result.rows[0].total;
}

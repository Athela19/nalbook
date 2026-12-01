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
  before?: unknown;
  after?: unknown;
  maskFields?: string[];
  ip?: string | null;
  requestId?: string | null;
};

function maskSnapshot(value: unknown, fields: string[]): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  const masked: Record<string, unknown> = { ...(value as Record<string, unknown>) };
  for (const field of fields) {
    if (field in masked) masked[field] = "***MASKED***";
  }
  return masked;
}

export function writeAudit(input: AuditInput, client?: PoolClient) {
  const sql = `
    INSERT INTO audit_logs
      (organization_id, user_id, action, entity_type, entity_id, changes, ip, request_id)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
  `;
  const maskFields = input.maskFields ?? [];
  const snapshot = {
    ...(input.before !== undefined
      ? { before: maskSnapshot(input.before, maskFields) }
      : {}),
    ...(input.after !== undefined
      ? { after: maskSnapshot(input.after, maskFields) }
      : {}),
    ...input.changes,
  };
  const params = [
    input.organizationId ?? null,
    input.userId ?? null,
    input.action,
    input.entityType ?? null,
    input.entityId ?? null,
    Object.keys(snapshot).length > 0 ? JSON.stringify(snapshot) : null,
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

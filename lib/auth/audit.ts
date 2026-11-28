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

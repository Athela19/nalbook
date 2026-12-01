import "server-only";
import { query } from "@/lib/db";
import { AuthError } from "@/lib/auth/errors";
import { writeAudit } from "@/lib/auth/audit";
import { diffChanges, maskTaxId } from "@/lib/auth/audit-diff";
import { getAllowedClientIds, assertClientAccess } from "./scope";
import type { CreateClientInput, UpdateClientInput } from "@/lib/validators/client";

export type ClientListItem = {
  id: string;
  client_code: string;
  client_type: string;
  name: string;
  npwp: string | null;
  nik: string | null;
  status: string;
  assigned_consultant: { id: string; name: string } | null;
  address: string;
  contact_person: string;
  phone: string;
  email: string;
  created_at: string;
  updated_at: string;
};

export type ClientDetail = Omit<ClientListItem, "npwp" | "nik"> & {
  npwp: string | null;
  nik: string | null;
};

type ClientRow = {
  id: string;
  organization_id: string;
  client_code: string;
  client_type: string;
  name: string;
  npwp: string | null;
  nik: string | null;
  address: string;
  contact_person: string;
  phone: string;
  email: string;
  status: string;
  assigned_consultant_id: string | null;
  created_at: string;
  updated_at: string;
  consultant_id?: string | null;
  consultant_name?: string | null;
};

export async function listClients(
  userId: string,
  organizationId: string,
  userPermissions: string[],
  options: {
    page?: number;
    pageSize?: number;
    q?: string;
    clientType?: string;
    status?: string;
    assignedConsultantId?: string;
    assigned?: "none";
    sort?: string;
    order?: string;
  } = {}
) {
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, options.pageSize ?? 20));
  const offset = (page - 1) * pageSize;

  const allowedIds = await getAllowedClientIds(userId, userPermissions);
  if (allowedIds !== null && allowedIds.length === 0) {
    return {
      data: [],
      meta: { page, page_size: pageSize, total: 0 },
    };
  }

  const conditions: string[] = [`c.organization_id = $1`];
  const params: unknown[] = [organizationId];
  let paramIndex = 2;

  if (allowedIds !== null) {
    conditions.push(`c.id = ANY($${paramIndex}::uuid[])`);
    params.push(allowedIds);
    paramIndex++;
  }

  if (options.status && options.status !== "all") {
    conditions.push(`c.status = $${paramIndex}`);
    params.push(options.status);
    paramIndex++;
  } else if (!options.status) {
    conditions.push(`c.status = 'active'`);
  }

  if (options.assigned === "none") {
    conditions.push(`c.assigned_consultant_id IS NULL`);
  }

  if (options.clientType) {
    conditions.push(`c.client_type = $${paramIndex}`);
    params.push(options.clientType);
    paramIndex++;
  }

  if (options.assignedConsultantId) {
    conditions.push(`c.assigned_consultant_id = $${paramIndex}::uuid`);
    params.push(options.assignedConsultantId);
    paramIndex++;
  }

  if (options.q) {
    conditions.push(`(c.name ILIKE $${paramIndex} OR c.client_code ILIKE $${paramIndex} OR c.npwp ILIKE $${paramIndex} OR c.nik ILIKE $${paramIndex})`);
    params.push(`%${options.q}%`);
    paramIndex++;
  }

  const whereClause = conditions.join(" AND ");

  const countSql = `SELECT count(*) as total FROM clients c WHERE ${whereClause}`;
  const countRes = await query<{ total: string }>(countSql, params);
  const total = parseInt(countRes.rows[0]?.total ?? "0", 10);

  const validSortColumns: Record<string, string> = {
    name: "c.name",
    client_code: "c.client_code",
    client_type: "c.client_type",
    created_at: "c.created_at",
    status: "c.status",
  };
  const sortCol = validSortColumns[options.sort ?? "created_at"] ?? "c.created_at";
  const sortOrder = options.order?.toUpperCase() === "ASC" ? "ASC" : "DESC";

  const dataSql = `
    SELECT 
      c.id, c.client_code, c.client_type, c.name, c.npwp, c.nik, c.status,
      c.address, c.contact_person, c.phone, c.email, c.created_at, c.updated_at,
      u.id as consultant_id, u.name as consultant_name
    FROM clients c
    LEFT JOIN users u ON c.assigned_consultant_id = u.id
    WHERE ${whereClause}
    ORDER BY ${sortCol} ${sortOrder}
    LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
  `;
  params.push(pageSize, offset);

  const res = await query<ClientRow>(dataSql, params);

  const data: ClientListItem[] = res.rows.map((row) => ({
    id: row.id,
    client_code: row.client_code,
    client_type: row.client_type,
    name: row.name,
    npwp: maskTaxId(row.npwp),
    nik: row.nik ? "***" + row.nik.slice(-4) : null,
    status: row.status,
    assigned_consultant: row.consultant_id ? { id: row.consultant_id, name: row.consultant_name ?? row.consultant_id } : null,
    address: row.address,
    contact_person: row.contact_person,
    phone: row.phone,
    email: row.email,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }));

  return {
    data,
    meta: {
      page,
      page_size: pageSize,
      total,
    },
  };
}

export type ClientSummary = {
  total: number;
  active: number;
  archived: number;
  unassigned: number;
};

export async function getClientSummary(
  userId: string,
  organizationId: string,
  userPermissions: string[],
): Promise<ClientSummary> {
  const empty: ClientSummary = { total: 0, active: 0, archived: 0, unassigned: 0 };
  const allowedIds = await getAllowedClientIds(userId, userPermissions);

  if (allowedIds !== null && allowedIds.length === 0) return empty;

  const conditions: string[] = [`c.organization_id = $1`];
  const params: unknown[] = [organizationId];

  if (allowedIds !== null) {
    conditions.push(`c.id = ANY($2::uuid[])`);
    params.push(allowedIds);
  }

  const res = await query<{
    total: string;
    active: string;
    archived: string;
    unassigned: string;
  }>(
    `
    SELECT
      count(*)::text AS total,
      count(*) FILTER (WHERE c.status = 'active')::text AS active,
      count(*) FILTER (WHERE c.status = 'archived')::text AS archived,
      count(*) FILTER (WHERE c.status = 'active' AND c.assigned_consultant_id IS NULL)::text AS unassigned
    FROM clients c
    WHERE ${conditions.join(" AND ")}
  `,
    params,
  );

  const row = res.rows[0];
  return {
    total: Number(row?.total ?? 0),
    active: Number(row?.active ?? 0),
    archived: Number(row?.archived ?? 0),
    unassigned: Number(row?.unassigned ?? 0),
  };
}

export async function getClientDetail(
  userId: string,
  organizationId: string,
  clientId: string,
  userPermissions: string[],
): Promise<ClientDetail> {
  await assertClientAccess(userId, organizationId, clientId, userPermissions);

  const res = await query<ClientRow>(
    `
    SELECT 
      c.*,
      u.id as consultant_id, u.name as consultant_name
    FROM clients c
    LEFT JOIN users u ON c.assigned_consultant_id = u.id
    WHERE c.id = $1 AND c.organization_id = $2
  `,
    [clientId, organizationId]
  );

  if (res.rows.length === 0) {
    throw new AuthError("NOT_FOUND", "Klien tidak ditemukan.", 404);
  }

  const row = res.rows[0];
  return {
    id: row.id,
    client_code: row.client_code,
    client_type: row.client_type,
    name: row.name,
    npwp: row.npwp,
    nik: row.nik,
    address: row.address,
    contact_person: row.contact_person,
    phone: row.phone,
    email: row.email,
    status: row.status,
    assigned_consultant: row.consultant_id ? { id: row.consultant_id, name: row.consultant_name ?? row.consultant_id } : null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function createClientRecord(
  userId: string,
  organizationId: string,
  input: CreateClientInput,
  ip?: string | null,
  requestId?: string | null,
) {
  const dupCheck = await query(`SELECT id FROM clients WHERE organization_id = $1 AND client_code = $2`, [
    organizationId,
    input.client_code,
  ]);
  if (dupCheck.rows.length > 0) {
    throw new AuthError("CONFLICT", `Kode klien "${input.client_code}" sudah digunakan.`, 409);
  }

  const res = await query<ClientRow>(
    `
    INSERT INTO clients (
      organization_id, client_code, client_type, name, npwp, nik, address, contact_person, phone, email, status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'active')
    RETURNING *
  `,
    [
      organizationId,
      input.client_code,
      input.client_type,
      input.name,
      input.npwp ?? null,
      input.nik ?? null,
      input.address,
      input.contact_person,
      input.phone,
      input.email,
    ]
  );

  const client = res.rows[0];

  await writeAudit({
    organizationId,
    userId,
    action: "client_created",
    entityType: "client",
    entityId: client.id,
    before: {},
    after: client,
    maskFields: ["npwp", "nik"],
    ip,
    requestId,
  });

  return client;
}

export async function updateClientRecord(
  userId: string,
  organizationId: string,
  clientId: string,
  userPermissions: string[],
  input: UpdateClientInput,
  ip?: string | null,
  requestId?: string | null,
) {
  await assertClientAccess(userId, organizationId, clientId, userPermissions);

  const oldRes = await query(`SELECT * FROM clients WHERE id = $1`, [clientId]);
  const oldClient = oldRes.rows[0];

  const fields: string[] = [];
  const params: unknown[] = [];
  let idx = 1;

  if (input.name !== undefined) {
    fields.push(`name = $${idx++}`);
    params.push(input.name);
  }
  if (input.npwp !== undefined) {
    fields.push(`npwp = $${idx++}`);
    params.push(input.npwp || null);
  }
  if (input.nik !== undefined) {
    fields.push(`nik = $${idx++}`);
    params.push(input.nik || null);
  }
  if (input.address !== undefined) {
    fields.push(`address = $${idx++}`);
    params.push(input.address);
  }
  if (input.contact_person !== undefined) {
    fields.push(`contact_person = $${idx++}`);
    params.push(input.contact_person);
  }
  if (input.phone !== undefined) {
    fields.push(`phone = $${idx++}`);
    params.push(input.phone);
  }
  if (input.email !== undefined) {
    fields.push(`email = $${idx++}`);
    params.push(input.email);
  }

  if (fields.length === 0) {
    return oldClient;
  }

  params.push(clientId);
  const updateSql = `UPDATE clients SET ${fields.join(", ")} WHERE id = $${idx} RETURNING *`;
  const res = await query<ClientRow>(updateSql, params);
  const updatedClient = res.rows[0];

  const changes = diffChanges(oldClient, updatedClient, ["npwp", "nik"]);

  await writeAudit({
    organizationId,
    userId,
    action: "client_updated",
    entityType: "client",
    entityId: clientId,
    changes,
    ip,
    requestId,
  });

  return updatedClient;
}

export async function archiveClientRecord(
  userId: string,
  organizationId: string,
  clientId: string,
  userPermissions: string[],
  reason: string,
  ip?: string | null,
  requestId?: string | null,
) {
  await assertClientAccess(userId, organizationId, clientId, userPermissions);

  const oldRes = await query(`SELECT * FROM clients WHERE id = $1`, [clientId]);
  const oldClient = oldRes.rows[0];

  if (oldClient.status === "archived") {
    throw new AuthError("CONFLICT", "Klien sudah diarsipkan sebelumnya.", 409);
  }

  const res = await query<ClientRow>(
    `UPDATE clients SET status = 'archived' WHERE id = $1 RETURNING *`,
    [clientId]
  );
  const updatedClient = res.rows[0];

  await writeAudit({
    organizationId,
    userId,
    action: "client_archived",
    entityType: "client",
    entityId: clientId,
    changes: { status: { old: "active", new: "archived" }, reason: { old: null, new: reason } },
    ip,
    requestId,
  });

  return updatedClient;
}

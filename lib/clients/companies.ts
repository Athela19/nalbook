import "server-only";
import { query } from "@/lib/db";
import { AuthError } from "@/lib/auth/errors";
import { writeAudit } from "@/lib/auth/audit";
import { diffChanges, maskTaxId } from "@/lib/auth/audit-diff";
import type { CreateCompanyInput, UpdateCompanyInput } from "@/lib/validators/company";

export type Company = {
  id: string;
  client_id: string;
  company_code: string;
  legal_name: string;
  npwp: string;
  pkp_status: string;
  address: string;
  contact_person: string;
  phone: string;
  email: string;
  tax_office: string;
  business_type: string;
  status: string;
  created_at: string;
  updated_at: string;
};

export type Actor = {
  userId: string;
  organizationId: string;
  ip?: string | null;
  requestId?: string | null;
};

type CompanyRow = Company;

function toCompany(row: CompanyRow): Company {
  return { ...row, npwp: row.npwp ?? "" };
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

export async function listCompanies(
  clientId: string,
  options: { page?: number; pageSize?: number; q?: string; status?: string } = {},
) {
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, options.pageSize ?? 20));
  const conditions = ["client_id = $1"];
  const params: unknown[] = [clientId];
  let index = 2;

  if (options.status) {
    conditions.push(`status = $${index++}`);
    params.push(options.status);
  }

  if (options.q) {
    conditions.push(`(legal_name ILIKE $${index} OR company_code ILIKE $${index})`);
    params.push(`%${options.q}%`);
    index++;
  }

  const where = conditions.join(" AND ");
  const count = await query<{ total: string }>(
    `SELECT count(*) AS total FROM companies WHERE ${where}`,
    params,
  );

  const result = await query<CompanyRow>(
    `
      SELECT * FROM companies
      WHERE ${where}
      ORDER BY legal_name
      LIMIT $${index} OFFSET $${index + 1}
    `,
    [...params, pageSize, (page - 1) * pageSize],
  );

  return {
    data: result.rows.map(toCompany),
    meta: { page, page_size: pageSize, total: Number(count.rows[0]?.total ?? 0) },
  };
}

export async function getCompanyForOrganization(
  organizationId: string,
  companyId: string,
): Promise<Company> {
  const result = await query<CompanyRow>(
    `
      SELECT co.* FROM companies co
      JOIN clients c ON c.id = co.client_id
      WHERE co.id = $1 AND c.organization_id = $2
    `,
    [companyId, organizationId],
  );

  const row = result.rows[0];
  if (!row) throw new AuthError("NOT_FOUND", "Perusahaan tidak ditemukan.", 404);

  return toCompany(row);
}

export async function getCompanyRecord(
  organizationId: string,
  clientId: string,
  companyId: string,
): Promise<Company> {  await findClient(clientId, organizationId);

  const result = await query<CompanyRow>(
    `SELECT * FROM companies WHERE id = $1 AND client_id = $2`,
    [companyId, clientId],
  );

  const row = result.rows[0];
  if (!row) throw new AuthError("NOT_FOUND", "Perusahaan tidak ditemukan.", 404);

  return toCompany(row);
}

export async function createCompanyRecord(
  actor: Actor,
  clientId: string,
  input: CreateCompanyInput,
): Promise<Company> {
  await findClient(clientId, actor.organizationId);

  const duplicate = await query(
    `SELECT 1 FROM companies WHERE client_id = $1 AND company_code = $2`,
    [clientId, input.company_code],
  );
  if (duplicate.rowCount) {
    throw new AuthError(
      "CONFLICT",
      `Kode perusahaan "${input.company_code}" sudah dipakai klien ini.`,
      409,
    );
  }

  const result = await query<CompanyRow>(
    `
      INSERT INTO companies (
        client_id, company_code, legal_name, npwp, pkp_status,
        address, contact_person, phone, email, tax_office, business_type
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *
    `,
    [
      clientId,
      input.company_code,
      input.legal_name,
      input.npwp,
      input.pkp_status,
      input.address,
      input.contact_person,
      input.phone,
      input.email,
      input.tax_office,
      input.business_type,
    ],
  );

  const company = toCompany(result.rows[0]);
  await writeAudit({
    organizationId: actor.organizationId,
    userId: actor.userId,
    action: "company_created",
    entityType: "company",
    entityId: company.id,
    after: company,
    maskFields: ["npwp"],
    ip: actor.ip,
    requestId: actor.requestId,
  });

  return company;
}

export async function updateCompanyRecord(
  actor: Actor,
  clientId: string,
  companyId: string,
  input: UpdateCompanyInput,
): Promise<Company> {
  const current = await getCompanyRecord(actor.organizationId, clientId, companyId);

  const fields: string[] = [];
  const params: unknown[] = [];
  let index = 1;

  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    fields.push(`${key} = $${index++}`);
    params.push(value);
  }

  if (fields.length === 0) return current;

  params.push(companyId, clientId);
  const result = await query<CompanyRow>(
    `UPDATE companies SET ${fields.join(", ")} WHERE id = $${index++} AND client_id = $${index} RETURNING *`,
    params,
  );

  const updated = toCompany(result.rows[0]);
  await writeAudit({
    organizationId: actor.organizationId,
    userId: actor.userId,
    action: "company_updated",
    entityType: "company",
    entityId: companyId,
    changes: diffChanges(current, updated, ["npwp"]),
    ip: actor.ip,
    requestId: actor.requestId,
  });

  return updated;
}

export async function archiveCompanyRecord(
  actor: Actor,
  clientId: string,
  companyId: string,
  reason: string,
): Promise<Company> {
  const current = await getCompanyRecord(actor.organizationId, clientId, companyId);

  if (current.status === "archived") {
    throw new AuthError("CONFLICT", "Perusahaan sudah diarsipkan sebelumnya.", 409);
  }

  const result = await query<CompanyRow>(
    `UPDATE companies SET status = 'archived' WHERE id = $1 AND client_id = $2 RETURNING *`,
    [companyId, clientId],
  );

  await writeAudit({
    organizationId: actor.organizationId,
    userId: actor.userId,
    action: "company_archived",
    entityType: "company",
    entityId: companyId,
    changes: {
      status: { old: "active", new: "archived" },
      reason: { old: null, new: reason },
    },
    ip: actor.ip,
    requestId: actor.requestId,
  });

  return toCompany(result.rows[0]);
}

export function maskCompanyTaxId(company: Company) {
  return { ...company, npwp: maskTaxId(company.npwp) };
}

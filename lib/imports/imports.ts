import "server-only";
import { createHash } from "node:crypto";
import { query, withTransaction } from "@/lib/db";
import { AuthError } from "@/lib/auth/errors";
import { writeAudit } from "@/lib/auth/audit";
import { getCompanyForOrganization } from "@/lib/clients/companies";
import { assertClientAccess, getAllowedClientIds } from "@/lib/clients/scope";
import {
  buildImportStorageKey,
  createImportJobId,
  removeImportFile,
  saveImportFile,
} from "@/lib/storage";
import { parseImportBuffer } from "./parse";
import type {
  ImportJobDetail,
  ImportJobSummary,
  ImportPaginationMeta,
  ImportRow,
  ImportStatus,
  ImportSummary,
  ImportType,
} from "./types";

type ImportActor = {
  userId: string;
  organizationId: string;
  permissions: string[];
  ip?: string | null;
  requestId?: string | null;
};

type JobRow = {
  id: string;
  company_id: string;
  company_name: string;
  client_name: string;
  import_type: ImportType;
  file_name: string;
  status: ImportStatus;
  total_rows: number;
  valid_rows: number;
  invalid_rows: number;
  error_message: string | null;
  uploaded_by_name: string;
  confirmed_by_name: string | null;
  confirmed_at: Date | string | null;
  created_at: Date | string;
};

function toIso(value: Date | string | null) {
  return value ? new Date(value).toISOString() : null;
}

function toJob(row: JobRow): ImportJobDetail {
  return {
    id: row.id,
    company_id: row.company_id,
    company_name: row.company_name,
    client_name: row.client_name,
    import_type: row.import_type,
    file_name: row.file_name,
    status: row.status,
    total_rows: row.total_rows,
    valid_rows: row.valid_rows,
    invalid_rows: row.invalid_rows,
    error_message: row.error_message,
    uploaded_by_name: row.uploaded_by_name,
    confirmed_by_name: row.confirmed_by_name,
    confirmed_at: toIso(row.confirmed_at),
    created_at: new Date(row.created_at).toISOString(),
  };
}

async function allowedClientIds(actor: ImportActor) {
  return getAllowedClientIds(actor.userId, actor.permissions);
}

export async function listImportJobs(
  actor: ImportActor,
  options: {
    page?: number;
    pageSize?: number;
    companyId?: string;
    status?: string;
    importType?: string;
    q?: string;
  } = {},
): Promise<{ data: ImportJobSummary[]; meta: ImportPaginationMeta }> {
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, options.pageSize ?? 20));
  const allowed = await allowedClientIds(actor);
  const conditions = ["c.organization_id = $1"];
  const params: unknown[] = [actor.organizationId];

  if (allowed !== null) {
    if (allowed.length === 0) {
      return { data: [], meta: { page, page_size: pageSize, total: 0 } };
    }
    conditions.push(`c.id = ANY($${params.length + 1})`);
    params.push(allowed);
  }

  if (options.companyId) {
    conditions.push(`j.company_id = $${params.length + 1}`);
    params.push(options.companyId);
  }

  if (options.status) {
    conditions.push(`j.status = $${params.length + 1}`);
    params.push(options.status);
  }

  if (options.importType) {
    conditions.push(`j.import_type = $${params.length + 1}`);
    params.push(options.importType);
  }

  if (options.q) {
    conditions.push(
      `(j.file_name ILIKE $${params.length + 1} OR co.legal_name ILIKE $${
        params.length + 1
      })`,
    );
    params.push(`%${options.q}%`);
  }

  const where = conditions.join(" AND ");
  const count = await query<{ total: string }>(
    `
      SELECT count(*) AS total
      FROM import_jobs j
      JOIN companies co ON co.id = j.company_id
      JOIN clients c ON c.id = co.client_id
      WHERE ${where}
    `,
    params,
  );

  const result = await query<JobRow>(
    `
      SELECT j.id, j.company_id, co.legal_name AS company_name, c.name AS client_name,
             j.import_type, j.file_name, j.status, j.total_rows, j.valid_rows,
             j.invalid_rows, j.error_message, u.name AS uploaded_by_name,
             cu.name AS confirmed_by_name, j.confirmed_at, j.created_at
      FROM import_jobs j
      JOIN companies co ON co.id = j.company_id
      JOIN clients c ON c.id = co.client_id
      JOIN users u ON u.id = j.uploaded_by
      LEFT JOIN users cu ON cu.id = j.confirmed_by
      WHERE ${where}
      ORDER BY j.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `,
    [...params, pageSize, (page - 1) * pageSize],
  );

  return {
    data: result.rows.map((row) => {
      const detail = toJob(row);
      return {
        id: detail.id,
        company_id: detail.company_id,
        company_name: detail.company_name,
        client_name: detail.client_name,
        import_type: detail.import_type,
        file_name: detail.file_name,
        status: detail.status,
        total_rows: detail.total_rows,
        valid_rows: detail.valid_rows,
        invalid_rows: detail.invalid_rows,
        error_message: detail.error_message,
        uploaded_by_name: detail.uploaded_by_name,
        confirmed_at: detail.confirmed_at,
        created_at: detail.created_at,
      };
    }),
    meta: {
      page,
      page_size: pageSize,
      total: Number(count.rows[0]?.total ?? 0),
    },
  };
}

export async function getImportSummary(actor: ImportActor): Promise<ImportSummary> {
  const allowed = await allowedClientIds(actor);
  const conditions = ["c.organization_id = $1"];
  const params: unknown[] = [actor.organizationId];

  if (allowed !== null) {
    if (allowed.length === 0) return { total: 0, preview: 0, confirmed: 0 };
    conditions.push(`c.id = ANY($${params.length + 1})`);
    params.push(allowed);
  }

  const result = await query<{
    total: string;
    preview: string;
    confirmed: string;
  }>(
    `
      SELECT count(*)::text AS total,
             count(*) FILTER (WHERE j.status = 'preview')::text AS preview,
             count(*) FILTER (WHERE j.status = 'confirmed')::text AS confirmed
      FROM import_jobs j
      JOIN companies co ON co.id = j.company_id
      JOIN clients c ON c.id = co.client_id
      WHERE ${conditions.join(" AND ")}
    `,
    params,
  );

  const row = result.rows[0];
  return {
    total: Number(row?.total ?? 0),
    preview: Number(row?.preview ?? 0),
    confirmed: Number(row?.confirmed ?? 0),
  };
}

export async function getImportJob(
  actor: ImportActor,
  jobId: string,
): Promise<ImportJobDetail> {
  const allowed = await allowedClientIds(actor);
  const conditions = ["j.id = $1", "c.organization_id = $2"];
  const params: unknown[] = [jobId, actor.organizationId];

  if (allowed !== null) {
    if (allowed.length === 0) {
      throw new AuthError("NOT_FOUND", "Import tidak ditemukan.", 404);
    }
    conditions.push(`c.id = ANY($${params.length + 1})`);
    params.push(allowed);
  }

  const result = await query<JobRow>(
    `
      SELECT j.id, j.company_id, co.legal_name AS company_name, c.name AS client_name,
             j.import_type, j.file_name, j.status, j.total_rows, j.valid_rows,
             j.invalid_rows, j.error_message, u.name AS uploaded_by_name,
             cu.name AS confirmed_by_name, j.confirmed_at, j.created_at
      FROM import_jobs j
      JOIN companies co ON co.id = j.company_id
      JOIN clients c ON c.id = co.client_id
      JOIN users u ON u.id = j.uploaded_by
      LEFT JOIN users cu ON cu.id = j.confirmed_by
      WHERE ${conditions.join(" AND ")}
    `,
    params,
  );

  const row = result.rows[0];
  if (!row) throw new AuthError("NOT_FOUND", "Import tidak ditemukan.", 404);
  return toJob(row);
}

export async function listImportRows(
  actor: ImportActor,
  jobId: string,
  options: { page?: number; pageSize?: number; status?: string } = {},
): Promise<{ data: ImportRow[]; meta: ImportPaginationMeta }> {
  await getImportJob(actor, jobId);
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(200, Math.max(1, options.pageSize ?? 50));
  const conditions = ["import_job_id = $1"];
  const params: unknown[] = [jobId];

  if (options.status) {
    conditions.push(`status = $${params.length + 1}`);
    params.push(options.status);
  }

  const where = conditions.join(" AND ");
  const count = await query<{ total: string }>(
    `SELECT count(*) AS total FROM import_rows WHERE ${where}`,
    params,
  );

  const result = await query<ImportRow>(
    `
      SELECT id, row_number, raw_data, normalized_data, business_key, status, error_message
      FROM import_rows
      WHERE ${where}
      ORDER BY row_number
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `,
    [...params, pageSize, (page - 1) * pageSize],
  );

  return {
    data: result.rows,
    meta: {
      page,
      page_size: pageSize,
      total: Number(count.rows[0]?.total ?? 0),
    },
  };
}

export async function createImportJob(
  actor: ImportActor,
  input: {
    companyId: string;
    importType: ImportType;
    fileName: string;
    buffer: Buffer;
  },
): Promise<ImportJobDetail> {
  const company = await getCompanyForOrganization(
    actor.organizationId,
    input.companyId,
  );

  if (company.status !== "active") {
    throw new AuthError(
      "CONFLICT",
      "Perusahaan sudah diarsipkan dan tidak dapat diimpor.",
      409,
    );
  }

  await assertClientAccess(
    actor.userId,
    actor.organizationId,
    company.client_id,
    actor.permissions,
  );

  const fileHash = createHash("sha256").update(input.buffer).digest("hex");
  const duplicate = await query<{ id: string }>(
    `SELECT id FROM import_jobs WHERE organization_id = $1 AND file_hash = $2`,
    [actor.organizationId, fileHash],
  );

  if (duplicate.rows[0]) {
    throw new AuthError(
      "CONFLICT",
      "File ini sudah pernah diimpor. Unduh riwayat import untuk memeriksa hasilnya.",
      409,
    );
  }

  let parsed;
  try {
    parsed = await parseImportBuffer(input.buffer, input.fileName, input.importType);
  } catch {
    parsed = {
      rows: [],
      error: "File tidak dapat dibaca. Pastikan format CSV atau XLSX valid.",
    };
  }

  let rows = parsed.rows;
  const keys = [
    ...new Set(
      rows
        .map((row) => row.businessKey)
        .filter((key): key is string => Boolean(key)),
    ),
  ];

  if (keys.length > 0) {
    const existing = await query<{ business_key: string }>(
      `
        SELECT DISTINCT r.business_key
        FROM import_rows r
        JOIN import_jobs j ON j.id = r.import_job_id
        WHERE j.organization_id = $1
          AND j.company_id = $2
          AND j.import_type = $3
          AND r.status = 'posted'
          AND r.business_key = ANY($4)
      `,
      [actor.organizationId, input.companyId, input.importType, keys],
    );
    const postedKeys = new Set(existing.rows.map((row) => row.business_key));

    if (postedKeys.size > 0) {
      rows = rows.map((row) => {
        if (!row.businessKey || !postedKeys.has(row.businessKey)) return row;
        return {
          ...row,
          status: "invalid" as const,
          errorMessage: [
            row.errorMessage,
            `Kunci bisnis "${row.businessKey}" sudah pernah diposting.`,
          ]
            .filter(Boolean)
            .join(" "),
        };
      });
    }
  }

  const validRows = rows.filter((row) => row.status === "valid").length;
  const invalidRows = rows.length - validRows;
  const status: ImportStatus = rows.length === 0 ? "failed" : "preview";
  const jobId = createImportJobId();
  const storageKey = buildImportStorageKey(
    actor.organizationId,
    jobId,
    input.fileName,
  );

  await saveImportFile(storageKey, input.buffer);

  try {
    await withTransaction(async (client) => {
      await client.query(
        `
          INSERT INTO import_jobs (
            id, organization_id, company_id, import_type, file_name, storage_key,
            file_hash, status, total_rows, valid_rows, invalid_rows, error_message,
            uploaded_by
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        `,
        [
          jobId,
          actor.organizationId,
          input.companyId,
          input.importType,
          input.fileName,
          storageKey,
          fileHash,
          status,
          rows.length,
          validRows,
          invalidRows,
          parsed.error,
          actor.userId,
        ],
      );

      for (let offset = 0; offset < rows.length; offset += 500) {
        const chunk = rows.slice(offset, offset + 500);
        const values: unknown[] = [];
        const placeholders = chunk.map((row, index) => {
          const base = index * 7;
          values.push(
            jobId,
            row.rowNumber,
            JSON.stringify(row.rawData),
            JSON.stringify(row.normalizedData),
            row.businessKey,
            row.status,
            row.errorMessage,
          );
          return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7})`;
        });

        await client.query(
          `
            INSERT INTO import_rows (
              import_job_id, row_number, raw_data, normalized_data,
              business_key, status, error_message
            ) VALUES ${placeholders.join(", ")}
          `,
          values,
        );
      }
    });
  } catch (error) {
    await removeImportFile(storageKey);
    if ((error as { code?: string }).code === "23505") {
      throw new AuthError(
        "CONFLICT",
        "File ini sudah pernah diimpor. Unduh riwayat import untuk memeriksa hasilnya.",
        409,
      );
    }
    throw error;
  }

  await writeAudit({
    organizationId: actor.organizationId,
    userId: actor.userId,
    action: "import_uploaded",
    entityType: "import_job",
    entityId: jobId,
    after: {
      company_id: input.companyId,
      import_type: input.importType,
      file_name: input.fileName,
      status,
      total_rows: rows.length,
      valid_rows: validRows,
      invalid_rows: invalidRows,
    },
    ip: actor.ip,
    requestId: actor.requestId,
  });

  return getImportJob(actor, jobId);
}

export async function confirmImport(
  actor: ImportActor,
  jobId: string,
  skipInvalid: boolean,
): Promise<ImportJobDetail> {
  await getImportJob(actor, jobId);

  await withTransaction(async (client) => {
    const locked = await client.query<{
      status: ImportStatus;
      error_message: string | null;
    }>(
      `
        SELECT status, error_message
        FROM import_jobs
        WHERE id = $1 AND organization_id = $2
        FOR UPDATE
      `,
      [jobId, actor.organizationId],
    );

    const job = locked.rows[0];
    if (!job) throw new AuthError("NOT_FOUND", "Import tidak ditemukan.", 404);
    if (job.status === "confirmed") return;

    if (job.error_message) {
      throw new AuthError("CONFLICT", job.error_message, 409);
    }

    const counts = await client.query<{ valid: number; invalid: number }>(
      `
        SELECT count(*) FILTER (WHERE status = 'valid')::int AS valid,
               count(*) FILTER (WHERE status = 'invalid')::int AS invalid
        FROM import_rows
        WHERE import_job_id = $1
      `,
      [jobId],
    );

    const valid = counts.rows[0]?.valid ?? 0;
    const invalid = counts.rows[0]?.invalid ?? 0;

    if (invalid > 0 && !skipInvalid) {
      throw new AuthError(
        "CONFLICT",
        `Masih ada ${invalid} baris tidak valid. Perbaiki file atau centang opsi lewati baris tidak valid.`,
        409,
      );
    }

    if (valid === 0) {
      throw new AuthError(
        "CONFLICT",
        "Tidak ada baris valid yang dapat dikonfirmasi.",
        409,
      );
    }

    await client.query(
      `UPDATE import_rows SET status = 'posted' WHERE import_job_id = $1 AND status = 'valid'`,
      [jobId],
    );
    await client.query(
      `UPDATE import_rows SET status = 'skipped' WHERE import_job_id = $1 AND status = 'invalid'`,
      [jobId],
    );
    await client.query(
      `
        UPDATE import_jobs
        SET status = 'confirmed', confirmed_by = $2, confirmed_at = now()
        WHERE id = $1
      `,
      [jobId, actor.userId],
    );

    await writeAudit(
      {
        organizationId: actor.organizationId,
        userId: actor.userId,
        action: "import_confirmed",
        entityType: "import_job",
        entityId: jobId,
        changes: {
          status: { old: job.status, new: "confirmed" },
          posted_rows: valid,
          skipped_rows: skipInvalid ? invalid : 0,
        },
        ip: actor.ip,
        requestId: actor.requestId,
      },
      client,
    );
  });

  return getImportJob(actor, jobId);
}

export async function getImportJobFile(
  actor: ImportActor,
  jobId: string,
): Promise<{ fileName: string; storageKey: string }> {
  const allowed = await allowedClientIds(actor);
  const conditions = ["j.id = $1", "c.organization_id = $2"];
  const params: unknown[] = [jobId, actor.organizationId];

  if (allowed !== null) {
    if (allowed.length === 0) {
      throw new AuthError("NOT_FOUND", "Import tidak ditemukan.", 404);
    }
    conditions.push(`c.id = ANY($${params.length + 1})`);
    params.push(allowed);
  }

  const result = await query<{ file_name: string; storage_key: string }>(
    `
      SELECT j.file_name, j.storage_key
      FROM import_jobs j
      JOIN companies co ON co.id = j.company_id
      JOIN clients c ON c.id = co.client_id
      WHERE ${conditions.join(" AND ")}
    `,
    params,
  );

  const row = result.rows[0];
  if (!row) throw new AuthError("NOT_FOUND", "Import tidak ditemukan.", 404);
  return { fileName: row.file_name, storageKey: row.storage_key };
}

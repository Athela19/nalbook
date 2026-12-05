import { handleApi } from "@/lib/api/handler";
import { apiError, apiList, apiOk } from "@/lib/api/response";
import { requireApiPermission } from "@/lib/auth/api";
import { requestMeta } from "@/lib/auth/request";
import {
  createImportJob,
  getImportSummary,
  listImportJobs,
} from "@/lib/imports/imports";
import {
  IMPORT_MAX_FILE_BYTES,
  IMPORT_TYPES,
  type ImportType,
} from "@/lib/imports/types";

const IMPORT_TYPE_VALUES = new Set<string>(IMPORT_TYPES.map((item) => item.value));

function isImportType(value: string): value is ImportType {
  return IMPORT_TYPE_VALUES.has(value);
}

export function GET(request: Request) {
  return handleApi(async () => {
    const user = await requireApiPermission("import.read");
    const url = new URL(request.url);
    const result = await listImportJobs(
      {
        userId: user.id,
        organizationId: user.organizationId,
        permissions: user.permissions,
      },
      {
        page: Number(url.searchParams.get("page") ?? 1) || 1,
        pageSize: Number(url.searchParams.get("page_size") ?? 20) || 20,
        companyId: url.searchParams.get("company_id") ?? undefined,
        status: url.searchParams.get("status") ?? undefined,
        importType: url.searchParams.get("import_type") ?? undefined,
        q: url.searchParams.get("q") ?? undefined,
      },
    );
    const summary = await getImportSummary({
      userId: user.id,
      organizationId: user.organizationId,
      permissions: user.permissions,
    });

    return apiList(result.data, { ...result.meta, summary });
  });
}

export function POST(request: Request) {
  return handleApi(async () => {
    const user = await requireApiPermission("import.write");

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return apiError(
        "VALIDATION_ERROR",
        "Unggahan harus memakai form multipart dengan field file, company_id, dan import_type.",
        400,
      );
    }

    const companyId = String(form.get("company_id") ?? "").trim();
    const importType = String(form.get("import_type") ?? "").trim();
    const file = form.get("file");

    if (!companyId) {
      return apiError("VALIDATION_ERROR", "Perusahaan wajib dipilih.", 400);
    }
    if (!isImportType(importType)) {
      return apiError("VALIDATION_ERROR", "Jenis import tidak valid.", 400);
    }
    if (!(file instanceof File) || file.size === 0) {
      return apiError("VALIDATION_ERROR", "File import wajib dipilih.", 400);
    }
    if (file.size > IMPORT_MAX_FILE_BYTES) {
      return apiError(
        "VALIDATION_ERROR",
        "Ukuran file maksimal 10 MB.",
        400,
      );
    }
    if (!/\.(csv|xlsx)$/i.test(file.name)) {
      return apiError(
        "VALIDATION_ERROR",
        "Format file harus CSV atau XLSX. Simpan Excel sebagai .xlsx terlebih dahulu.",
        400,
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const meta = requestMeta(request.headers);
    const job = await createImportJob(
      {
        userId: user.id,
        organizationId: user.organizationId,
        permissions: user.permissions,
        ip: meta.ip,
        requestId: meta.requestId,
      },
      {
        companyId,
        importType,
        fileName: file.name,
        buffer,
      },
    );

    return apiOk(job, 201);
  });
}

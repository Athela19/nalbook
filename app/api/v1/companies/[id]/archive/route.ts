import { handleApi } from "@/lib/api/handler";
import { apiError, apiOk } from "@/lib/api/response";
import { requireApiPermission } from "@/lib/auth/api";
import { requestMeta } from "@/lib/auth/request";
import { assertClientAccess } from "@/lib/clients/scope";
import { archiveCompanyRecord, getCompanyForOrganization } from "@/lib/clients/companies";


export function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handleApi(async () => {
    const user = await requireApiPermission("client.write");
    const { id } = await params;
    const company = await getCompanyForOrganization(user.organizationId, id);
    await assertClientAccess(
      user.id,
      user.organizationId,
      company.client_id,
      user.permissions,
    );

    let reason = "";
    try {
      const body = (await request.json()) as { reason?: unknown };
      if (typeof body.reason === "string") reason = body.reason.trim();
    } catch {
      reason = "";
    }

    if (reason.length < 3) {
      return apiError(
        "VALIDATION_ERROR",
        "Alasan pengarsipan wajib diisi minimal 3 karakter.",
        400,
      );
    }

    const meta = requestMeta(request.headers);
    const archived = await archiveCompanyRecord(
      {
        userId: user.id,
        organizationId: user.organizationId,
        ip: meta.ip,
        requestId: meta.requestId,
      },
      company.client_id,
      id,
      reason,
    );

    return apiOk(archived);
  });
}

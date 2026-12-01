import { handleApi } from "@/lib/api/handler";
import { apiError, apiOk } from "@/lib/api/response";
import { requireApiPermission } from "@/lib/auth/api";
import { requestMeta } from "@/lib/auth/request";
import { archiveClientRecord } from "@/lib/clients/clients";


export function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handleApi(async () => {
    const user = await requireApiPermission("client.write");
    const { id } = await params;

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
    const client = await archiveClientRecord(
      user.id,
      user.organizationId,
      id,
      user.permissions,
      reason,
      meta.ip,
      meta.requestId,
    );

    return apiOk(client);
  });
}

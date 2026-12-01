import { handleApi } from "@/lib/api/handler";
import { apiError, apiList } from "@/lib/api/response";
import { requireApiPermission } from "@/lib/auth/api";
import { assertClientAccess } from "@/lib/clients/scope";
import { listCompanies } from "@/lib/clients/companies";


export function GET(request: Request) {
  return handleApi(async () => {
    const user = await requireApiPermission("client.read");
    const url = new URL(request.url);
    const clientId = url.searchParams.get("client_id");

    if (!clientId) {
      return apiError(
        "VALIDATION_ERROR",
        "Parameter client_id wajib diisi untuk daftar perusahaan.",
        400,
      );
    }

    await assertClientAccess(user.id, user.organizationId, clientId, user.permissions);

    const result = await listCompanies(clientId, {
      page: Number(url.searchParams.get("page") ?? 1) || 1,
      pageSize: Number(url.searchParams.get("page_size") ?? 20) || 20,
      q: url.searchParams.get("q") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
    });

    return apiList(result.data, result.meta);
  });
}

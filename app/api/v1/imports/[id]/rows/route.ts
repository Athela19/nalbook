import { handleApi } from "@/lib/api/handler";
import { apiList } from "@/lib/api/response";
import { requireApiPermission } from "@/lib/auth/api";
import { listImportRows } from "@/lib/imports/imports";

type Params = { params: Promise<{ id: string }> };

export function GET(request: Request, { params }: Params) {
  return handleApi(async () => {
    const user = await requireApiPermission("import.read");
    const { id } = await params;
    const url = new URL(request.url);
    const result = await listImportRows(
      {
        userId: user.id,
        organizationId: user.organizationId,
        permissions: user.permissions,
      },
      id,
      {
        page: Number(url.searchParams.get("page") ?? 1) || 1,
        pageSize: Number(url.searchParams.get("page_size") ?? 50) || 50,
        status: url.searchParams.get("status") ?? undefined,
      },
    );
    return apiList(result.data, result.meta);
  });
}

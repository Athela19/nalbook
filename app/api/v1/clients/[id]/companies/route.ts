import { handleApi, validationError } from "@/lib/api/handler";
import { apiList, apiOk } from "@/lib/api/response";
import { requireApiPermission } from "@/lib/auth/api";
import { requestMeta } from "@/lib/auth/request";
import { createCompanySchema } from "@/lib/validators/company";
import { assertClientAccess } from "@/lib/clients/scope";
import { createCompanyRecord, listCompanies } from "@/lib/clients/companies";


type Params = { params: Promise<{ id: string }> };

export function GET(request: Request, { params }: Params) {
  return handleApi(async () => {
    const user = await requireApiPermission("client.read");
    const { id } = await params;
    await assertClientAccess(user.id, user.organizationId, id, user.permissions);

    const url = new URL(request.url);
    const result = await listCompanies(id, {
      page: Number(url.searchParams.get("page") ?? 1) || 1,
      pageSize: Number(url.searchParams.get("page_size") ?? 20) || 20,
      q: url.searchParams.get("q") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
    });

    return apiList(result.data, result.meta);
  });
}

export function POST(request: Request, { params }: Params) {
  return handleApi(async () => {
    const user = await requireApiPermission("client.write");
    const { id } = await params;
    await assertClientAccess(user.id, user.organizationId, id, user.permissions);

    const parsed = createCompanySchema.safeParse(await request.json());
    if (!parsed.success) return validationError(parsed.error.issues);

    const meta = requestMeta(request.headers);
    const company = await createCompanyRecord(
      {
        userId: user.id,
        organizationId: user.organizationId,
        ip: meta.ip,
        requestId: meta.requestId,
      },
      id,
      parsed.data,
    );

    return apiOk(company, 201);
  });
}

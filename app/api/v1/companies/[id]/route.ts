import { handleApi, validationError } from "@/lib/api/handler";
import { apiOk } from "@/lib/api/response";
import { requireApiPermission } from "@/lib/auth/api";
import { requestMeta } from "@/lib/auth/request";
import { updateCompanySchema } from "@/lib/validators/company";
import { assertClientAccess } from "@/lib/clients/scope";
import { getCompanyForOrganization, updateCompanyRecord } from "@/lib/clients/companies";


type Params = { params: Promise<{ id: string }> };

export function GET(_request: Request, { params }: Params) {
  return handleApi(async () => {
    const user = await requireApiPermission("client.read");
    const { id } = await params;
    const company = await getCompanyForOrganization(user.organizationId, id);
    await assertClientAccess(
      user.id,
      user.organizationId,
      company.client_id,
      user.permissions,
    );
    return apiOk(company);
  });
}

export function PATCH(request: Request, { params }: Params) {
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

    const parsed = updateCompanySchema.safeParse(await request.json());
    if (!parsed.success) return validationError(parsed.error.issues);

    const meta = requestMeta(request.headers);
    const updated = await updateCompanyRecord(
      {
        userId: user.id,
        organizationId: user.organizationId,
        ip: meta.ip,
        requestId: meta.requestId,
      },
      company.client_id,
      id,
      parsed.data,
    );

    return apiOk(updated);
  });
}

import { handleApi, validationError } from "@/lib/api/handler";
import { apiOk } from "@/lib/api/response";
import { requireApiPermission } from "@/lib/auth/api";
import { requestMeta } from "@/lib/auth/request";
import { updateClientSchema } from "@/lib/validators/client";
import { getClientDetail, updateClientRecord } from "@/lib/clients/clients";


type Params = { params: Promise<{ id: string }> };

export function GET(_request: Request, { params }: Params) {
  return handleApi(async () => {
    const user = await requireApiPermission("client.read");
    const { id } = await params;
    const client = await getClientDetail(
      user.id,
      user.organizationId,
      id,
      user.permissions,
    );
    return apiOk(client);
  });
}

export function PATCH(request: Request, { params }: Params) {
  return handleApi(async () => {
    const user = await requireApiPermission("client.write");
    const { id } = await params;
    const parsed = updateClientSchema.safeParse(await request.json());
    if (!parsed.success) return validationError(parsed.error.issues);

    const meta = requestMeta(request.headers);
    const client = await updateClientRecord(
      user.id,
      user.organizationId,
      id,
      user.permissions,
      parsed.data,
      meta.ip,
      meta.requestId,
    );

    return apiOk(client);
  });
}

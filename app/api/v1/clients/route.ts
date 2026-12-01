import { handleApi, validationError } from "@/lib/api/handler";
import { apiList, apiOk } from "@/lib/api/response";
import { requireApiPermission } from "@/lib/auth/api";
import { requestMeta } from "@/lib/auth/request";
import { createClientSchema } from "@/lib/validators/client";
import { createClientRecord, getClientSummary, listClients } from "@/lib/clients/clients";


export function GET(request: Request) {
  return handleApi(async () => {
    const user = await requireApiPermission("client.read");
    const url = new URL(request.url);

    const result = await listClients(user.id, user.organizationId, user.permissions, {
      page: Number(url.searchParams.get("page") ?? 1) || 1,
      pageSize: Number(url.searchParams.get("page_size") ?? 20) || 20,
      q: url.searchParams.get("q") ?? undefined,
      clientType: url.searchParams.get("client_type") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      assigned: url.searchParams.get("assigned") === "none" ? "none" : undefined,
      assignedConsultantId: url.searchParams.get("assigned_consultant_id") ?? undefined,
      sort: url.searchParams.get("sort") ?? undefined,
      order: url.searchParams.get("order") ?? undefined,
    });

    const summary = await getClientSummary(user.id, user.organizationId, user.permissions);

    return apiList(result.data, { ...result.meta, summary });
  });
}

export function POST(request: Request) {
  return handleApi(async () => {
    const user = await requireApiPermission("client.write");
    const parsed = createClientSchema.safeParse(await request.json());
    if (!parsed.success) return validationError(parsed.error.issues);

    const meta = requestMeta(request.headers);
    const client = await createClientRecord(
      user.id,
      user.organizationId,
      parsed.data,
      meta.ip,
      meta.requestId,
    );

    return apiOk(client, 201);
  });
}

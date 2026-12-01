import { handleApi, validationError } from "@/lib/api/handler";
import { apiList, apiOk } from "@/lib/api/response";
import { requireApiPermission } from "@/lib/auth/api";
import { requestMeta } from "@/lib/auth/request";
import { assignClientSchema } from "@/lib/validators/assignment";
import { assertClientAccess } from "@/lib/clients/scope";
import { assignClient, listAssignments } from "@/lib/clients/assignments";


type Params = { params: Promise<{ id: string }> };

export function GET(_request: Request, { params }: Params) {
  return handleApi(async () => {
    const user = await requireApiPermission("client.read");
    const { id } = await params;
    await assertClientAccess(user.id, user.organizationId, id, user.permissions);

    const assignments = await listAssignments(id);
    return apiList(assignments);
  });
}

export function POST(request: Request, { params }: Params) {
  return handleApi(async () => {
    const user = await requireApiPermission("client.assign");
    const { id } = await params;
    await assertClientAccess(user.id, user.organizationId, id, user.permissions);

    const parsed = assignClientSchema.safeParse(await request.json());
    if (!parsed.success) return validationError(parsed.error.issues);

    const meta = requestMeta(request.headers);
    const assignment = await assignClient(
      {
        userId: user.id,
        organizationId: user.organizationId,
        ip: meta.ip,
        requestId: meta.requestId,
      },
      id,
      parsed.data,
    );

    return apiOk(assignment, 201);
  });
}

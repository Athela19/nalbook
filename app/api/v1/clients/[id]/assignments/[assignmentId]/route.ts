import { handleApi } from "@/lib/api/handler";
import { apiOk } from "@/lib/api/response";
import { requireApiPermission } from "@/lib/auth/api";
import { requestMeta } from "@/lib/auth/request";
import { assertClientAccess } from "@/lib/clients/scope";
import { removeAssignment } from "@/lib/clients/assignments";


type Params = { params: Promise<{ id: string; assignmentId: string }> };

export function DELETE(request: Request, { params }: Params) {
  return handleApi(async () => {
    const user = await requireApiPermission("client.assign");
    const { id, assignmentId } = await params;
    await assertClientAccess(user.id, user.organizationId, id, user.permissions);

    const meta = requestMeta(request.headers);
    await removeAssignment(
      {
        userId: user.id,
        organizationId: user.organizationId,
        ip: meta.ip,
        requestId: meta.requestId,
      },
      id,
      assignmentId,
    );

    return apiOk({ removed: true });
  });
}

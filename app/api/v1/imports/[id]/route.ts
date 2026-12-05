import { handleApi } from "@/lib/api/handler";
import { apiOk } from "@/lib/api/response";
import { requireApiPermission } from "@/lib/auth/api";
import { getImportJob } from "@/lib/imports/imports";

type Params = { params: Promise<{ id: string }> };

export function GET(_request: Request, { params }: Params) {
  return handleApi(async () => {
    const user = await requireApiPermission("import.read");
    const { id } = await params;
    const job = await getImportJob(
      {
        userId: user.id,
        organizationId: user.organizationId,
        permissions: user.permissions,
      },
      id,
    );
    return apiOk(job);
  });
}

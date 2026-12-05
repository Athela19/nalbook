import { handleApi, validationError } from "@/lib/api/handler";
import { apiOk } from "@/lib/api/response";
import { requireApiPermission } from "@/lib/auth/api";
import { requestMeta } from "@/lib/auth/request";
import { confirmImport } from "@/lib/imports/imports";
import { confirmImportSchema } from "@/lib/validators/import";

type Params = { params: Promise<{ id: string }> };

export function POST(request: Request, { params }: Params) {
  return handleApi(async () => {
    const user = await requireApiPermission("import.write");
    const { id } = await params;

    let body: unknown = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const parsed = confirmImportSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error.issues);

    const meta = requestMeta(request.headers);
    const job = await confirmImport(
      {
        userId: user.id,
        organizationId: user.organizationId,
        permissions: user.permissions,
        ip: meta.ip,
        requestId: meta.requestId,
      },
      id,
      parsed.data.skip_invalid ?? false,
    );

    return apiOk(job);
  });
}

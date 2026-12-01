import { handleApi } from "@/lib/api/handler";
import { apiList } from "@/lib/api/response";
import { requireApiPermission } from "@/lib/auth/api";
import { listAssignableUsers } from "@/lib/clients/assignments";


export function GET() {
  return handleApi(async () => {
    const user = await requireApiPermission("client.read");
    const consultants = await listAssignableUsers(user.organizationId);
    return apiList(consultants);
  });
}

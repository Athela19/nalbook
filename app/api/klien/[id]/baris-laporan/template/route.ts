import { getCurrentUser } from "@/src/server/auth/session";
import { apiError, apiOk } from "@/src/server/api/response";
import { salinTemplateBarisLaporan } from "@/src/server/barislaporan/service";
import { getKlienById } from "@/src/server/klien/service";

type Params = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }
  const { id } = await params;
  const klien = await getKlienById(id);
  if (!klien) {
    return apiError("KLIEN_NOT_FOUND", 404);
  }
  if (!klien.aktif) {
    return apiError("KLIEN_NONAKTIF", 400);
  }
  try {
    const result = await salinTemplateBarisLaporan(klien.id, user.id);
    return apiOk(result, 201);
  } catch {
    return apiError("BARIS_LAPORAN_INVALID_DATA", 400);
  }
}

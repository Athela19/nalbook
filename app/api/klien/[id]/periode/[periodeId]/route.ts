import { getCurrentUser } from "@/src/server/auth/session";
import { apiError, apiOk } from "@/src/server/api/response";
import {
  deletePeriode,
  getKlienById,
  getPeriodeById,
  updatePeriode,
} from "@/src/server/klien/service";
import { periodeSchema } from "@/src/server/klien/validation";

type Params = { params: Promise<{ id: string; periodeId: string }> };

export async function PUT(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }
  const { id, periodeId } = await params;
  const klien = await getKlienById(id);
  if (!klien) {
    return apiError("KLIEN_NOT_FOUND", 404);
  }
  if (!klien.aktif) {
    return apiError("KLIEN_NONAKTIF", 400);
  }
  const existing = await getPeriodeById(klien.id, periodeId);
  if (!existing) {
    return apiError("PERIODE_NOT_FOUND", 404);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("PERIODE_INVALID_DATA", 400);
  }
  const parsed = periodeSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("PERIODE_INVALID_DATA", 400);
  }

  try {
    await updatePeriode(klien.id, periodeId, parsed.data, user.id);
    return apiOk({ periode: { id: periodeId, ...parsed.data } });
  } catch {
    return apiError("PERIODE_INVALID_DATA", 400);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }
  const { id, periodeId } = await params;
  const klien = await getKlienById(id);
  if (!klien) {
    return apiError("KLIEN_NOT_FOUND", 404);
  }
  if (!klien.aktif) {
    return apiError("KLIEN_NONAKTIF", 400);
  }
  const existing = await getPeriodeById(klien.id, periodeId);
  if (!existing) {
    return apiError("PERIODE_NOT_FOUND", 404);
  }
  await deletePeriode(klien.id, periodeId);
  return apiOk({ deleted: true });
}

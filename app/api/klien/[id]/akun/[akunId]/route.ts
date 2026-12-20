import { getCurrentUser } from "@/src/server/auth/session";
import { apiError, apiOk } from "@/src/server/api/response";
import {
  deleteAkun,
  getAkunById,
  updateAkun,
} from "@/src/server/akun/service";
import { akunSchema } from "@/src/server/akun/validation";
import { getKlienById } from "@/src/server/klien/service";

type Params = { params: Promise<{ id: string; akunId: string }> };

export async function PUT(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }

  const { id, akunId } = await params;
  const klien = await getKlienById(id);
  if (!klien) {
    return apiError("KLIEN_NOT_FOUND", 404);
  }
  if (!klien.aktif) {
    return apiError("KLIEN_NONAKTIF", 400);
  }
  const existing = await getAkunById(klien.id, akunId);
  if (!existing) {
    return apiError("AKUN_NOT_FOUND", 404);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("AKUN_INVALID_DATA", 400);
  }

  const parsed = akunSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("AKUN_INVALID_DATA", 400);
  }

  try {
    const updated = await updateAkun(
      klien.id,
      akunId,
      parsed.data,
      user.id,
    );
    if (!updated) {
      return apiError("AKUN_INVALID_DATA", 400);
    }
    return apiOk({ akun: { id: akunId, ...parsed.data } });
  } catch {
    return apiError("AKUN_INVALID_DATA", 400);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }

  const { id, akunId } = await params;
  const klien = await getKlienById(id);
  if (!klien) {
    return apiError("KLIEN_NOT_FOUND", 404);
  }
  if (!klien.aktif) {
    return apiError("KLIEN_NONAKTIF", 400);
  }
  const existing = await getAkunById(klien.id, akunId);
  if (!existing) {
    return apiError("AKUN_NOT_FOUND", 404);
  }

  await deleteAkun(klien.id, akunId);
  return apiOk({ deleted: true });
}

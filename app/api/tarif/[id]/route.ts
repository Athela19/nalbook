import { getCurrentUser } from "@/src/server/auth/session";
import { apiError, apiOk } from "@/src/server/api/response";
import {
  deleteTarif,
  getTarifById,
  updateTarif,
} from "@/src/server/tarif/service";
import { tarifSchema } from "@/src/server/tarif/validation";
import { getKlienById } from "@/src/server/klien/service";

type Params = { params: Promise<{ id: string }> };

async function tarifDanKlien(id: string) {
  const tarif = await getTarifById(id);
  if (!tarif) {
    return null;
  }
  if (tarif.klienId) {
    const klien = await getKlienById(tarif.klienId);
    if (!klien || !klien.aktif) {
      return null;
    }
  }
  return tarif;
}

export async function PUT(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }
  const { id } = await params;
  const existing = await tarifDanKlien(id);
  if (!existing) {
    return apiError("TARIF_NOT_FOUND", 404);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("TARIF_INVALID_DATA", 400);
  }
  const parsed = tarifSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("TARIF_INVALID_DATA", 400);
  }

  try {
    const result = await updateTarif(
      id,
      existing.klienId,
      parsed.data,
      user.id,
    );
    if (!result.ok) {
      return apiError("TARIF_OVERLAP", 409);
    }
    return apiOk({ tarif: { id, ...parsed.data } });
  } catch {
    return apiError("TARIF_INVALID_DATA", 400);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }
  const { id } = await params;
  const existing = await tarifDanKlien(id);
  if (!existing) {
    return apiError("TARIF_NOT_FOUND", 404);
  }
  await deleteTarif(id);
  return apiOk({ deleted: true });
}

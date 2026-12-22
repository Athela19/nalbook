import { getCurrentUser } from "@/src/server/auth/session";
import { apiError, apiOk } from "@/src/server/api/response";
import {
  deleteBarisLaporan,
  getBarisLaporanById,
  updateBarisLaporan,
} from "@/src/server/barislaporan/service";
import { barisLaporanSchema } from "@/src/server/barislaporan/validation";
import { getKlienById } from "@/src/server/klien/service";

type Params = { params: Promise<{ id: string; barisId: string }> };

export async function PUT(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }
  const { id, barisId } = await params;
  const klien = await getKlienById(id);
  if (!klien) {
    return apiError("KLIEN_NOT_FOUND", 404);
  }
  if (!klien.aktif) {
    return apiError("KLIEN_NONAKTIF", 400);
  }
  const existing = await getBarisLaporanById(klien.id, barisId);
  if (!existing) {
    return apiError("BARIS_LAPORAN_NOT_FOUND", 404);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("BARIS_LAPORAN_INVALID_DATA", 400);
  }
  const parsed = barisLaporanSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("BARIS_LAPORAN_INVALID_DATA", 400);
  }

  try {
    const updated = await updateBarisLaporan(
      klien.id,
      barisId,
      parsed.data,
      user.id,
    );
    if (!updated) {
      return apiError("BARIS_LAPORAN_INVALID_DATA", 400);
    }
    return apiOk({ baris: { id: barisId, ...parsed.data } });
  } catch {
    return apiError("BARIS_LAPORAN_INVALID_DATA", 400);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }
  const { id, barisId } = await params;
  const klien = await getKlienById(id);
  if (!klien) {
    return apiError("KLIEN_NOT_FOUND", 404);
  }
  if (!klien.aktif) {
    return apiError("KLIEN_NONAKTIF", 400);
  }
  const existing = await getBarisLaporanById(klien.id, barisId);
  if (!existing) {
    return apiError("BARIS_LAPORAN_NOT_FOUND", 404);
  }
  await deleteBarisLaporan(klien.id, barisId);
  return apiOk({ deleted: true });
}

import { getCurrentUser } from "@/src/server/auth/session";
import { apiError, apiOk } from "@/src/server/api/response";
import {
  getKlienById,
  listSaldoAwal,
  simpanSaldoAwal,
} from "@/src/server/klien/service";
import { saldoAwalSchema } from "@/src/server/klien/validation";

type Params = { params: Promise<{ id: string; periodeId: string }> };

export async function GET(_request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }
  const { id, periodeId } = await params;
  const klien = await getKlienById(id);
  if (!klien) {
    return apiError("KLIEN_NOT_FOUND", 404);
  }
  const baris = await listSaldoAwal(klien.id, periodeId);
  if (!baris) {
    return apiError("PERIODE_NOT_FOUND", 404);
  }
  return apiOk({ baris });
}

export async function POST(request: Request, { params }: Params) {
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("SALDO_AWAL_INVALID_DATA", 400);
  }
  const parsed = saldoAwalSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("SALDO_AWAL_INVALID_DATA", 400);
  }

  try {
    const result = await simpanSaldoAwal(
      klien.id,
      periodeId,
      parsed.data.baris,
    );
    if (!result.ok) {
      if (result.kind === "periode") {
        return apiError("PERIODE_NOT_FOUND", 404);
      }
      if (result.kind === "seimbang") {
        return apiError("SALDO_AWAL_TIDAK_SEIMBANG", 400);
      }
      return apiError("SALDO_AWAL_INVALID_DATA", 400);
    }
    return apiOk({
      tersimpan: result.tersimpan,
      totalDebet: result.totalDebet,
      totalKredit: result.totalKredit,
    });
  } catch {
    return apiError("SALDO_AWAL_INVALID_DATA", 400);
  }
}

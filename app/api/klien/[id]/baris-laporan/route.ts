import { getCurrentUser } from "@/src/server/auth/session";
import { apiError, apiOk } from "@/src/server/api/response";
import {
  createBarisLaporan,
  listBarisLaporan,
} from "@/src/server/barislaporan/service";
import { barisLaporanSchema } from "@/src/server/barislaporan/validation";
import { getKlienById } from "@/src/server/klien/service";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }
  const { id } = await params;
  const klien = await getKlienById(id);
  if (!klien) {
    return apiError("KLIEN_NOT_FOUND", 404);
  }
  const jenis = new URL(request.url).searchParams.get("jenis") ?? undefined;
  const baris = await listBarisLaporan(klien.id, jenis);
  return apiOk({ baris });
}

export async function POST(request: Request, { params }: Params) {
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
    const barisId = await createBarisLaporan(
      klien.id,
      parsed.data,
      user.id,
    );
    if (!barisId) {
      return apiError("BARIS_LAPORAN_INVALID_DATA", 400);
    }
    return apiOk({ baris: { id: barisId, ...parsed.data } }, 201);
  } catch {
    return apiError("BARIS_LAPORAN_INVALID_DATA", 400);
  }
}

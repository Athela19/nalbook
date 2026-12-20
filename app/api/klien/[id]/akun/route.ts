import { getCurrentUser } from "@/src/server/auth/session";
import { apiError, apiOk } from "@/src/server/api/response";
import { createAkun, listAkunByKlien } from "@/src/server/akun/service";
import { akunSchema } from "@/src/server/akun/validation";
import { getKlienById } from "@/src/server/klien/service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }

  const { id } = await params;
  const klien = await getKlienById(id);
  if (!klien) {
    return apiError("KLIEN_NOT_FOUND", 404);
  }

  const rows = await listAkunByKlien(klien.id);
  return apiOk({ rows });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }

  const { id } = await params;
  const klien = await getKlienById(id);
  if (!klien) {
    return apiError("KLIEN_NOT_FOUND", 404);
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
    const akunId = await createAkun(klien.id, parsed.data, user.id);
    if (!akunId) {
      return apiError("AKUN_INVALID_DATA", 400);
    }
    return apiOk({ akun: { id: akunId, ...parsed.data } }, 201);
  } catch {
    return apiError("AKUN_INVALID_DATA", 400);
  }
}

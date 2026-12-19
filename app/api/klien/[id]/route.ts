import { getCurrentUser } from "@/src/server/auth/session";
import { apiError, apiOk } from "@/src/server/api/response";
import {
  deleteKlien,
  getKlienById,
  listPeriode,
  updateKlien,
} from "@/src/server/klien/service";
import { klienSchema } from "@/src/server/klien/validation";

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

  const periods = await listPeriode(klien.id);
  return apiOk({ klien, periods });
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }

  const { id } = await params;
  const existing = await getKlienById(id);
  if (!existing) {
    return apiError("KLIEN_NOT_FOUND", 404);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("KLIEN_INVALID_DATA", 400);
  }

  const parsed = klienSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("KLIEN_INVALID_DATA", 400);
  }

  try {
    await updateKlien(id, parsed.data, user.id);
    return apiOk({ klien: { id, ...parsed.data } });
  } catch {
    return apiError("KLIEN_INVALID_DATA", 400);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }

  const { id } = await params;
  const existing = await getKlienById(id);
  if (!existing) {
    return apiError("KLIEN_NOT_FOUND", 404);
  }

  await deleteKlien(id);
  return apiOk({ deleted: true });
}

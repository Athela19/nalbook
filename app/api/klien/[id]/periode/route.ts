import { getCurrentUser } from "@/src/server/auth/session";
import { apiError, apiOk } from "@/src/server/api/response";
import { createPeriode, getKlienById } from "@/src/server/klien/service";
import { periodeSchema } from "@/src/server/klien/validation";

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
    return apiError("PERIODE_INVALID_DATA", 400);
  }

  const parsed = periodeSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("PERIODE_INVALID_DATA", 400);
  }

  try {
    const periodeId = await createPeriode(id, parsed.data, user.id);
    return apiOk(
      {
        periode: {
          id: periodeId,
          klienId: id,
          ...parsed.data,
          status: "draft",
        },
      },
      201,
    );
  } catch {
    return apiError("PERIODE_INVALID_DATA", 400);
  }
}

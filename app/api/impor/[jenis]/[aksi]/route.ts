import { getCurrentUser } from "@/src/server/auth/session";
import { apiError, apiOk } from "@/src/server/api/response";
import { isImportJenis } from "@/src/lib/impor";
import {
  batchImporSchema,
  chunkImporSchema,
  startImporSchema,
} from "@/src/server/impor/validation";
import {
  abortBatch,
  chunkBatch,
  completeBatch,
  startBatch,
} from "@/src/server/impor/service";
import { getKlienById } from "@/src/server/klien/service";

const AKSI = ["start", "chunk", "abort", "complete"] as const;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ jenis: string; aksi: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }
  const { jenis, aksi } = await params;
  if (!isImportJenis(jenis)) {
    return apiError("IMPOR_JENIS_NOT_FOUND", 404);
  }
  if (!(AKSI as readonly string[]).includes(aksi)) {
    return apiError("IMPOR_DATA_INVALID", 404);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("IMPOR_DATA_INVALID", 400);
  }

  try {
    if (aksi === "start") {
      const parsed = startImporSchema.safeParse(body);
      if (!parsed.success) {
        return apiError("IMPOR_DATA_INVALID", 400);
      }
      let klienId: string | null = null;
      if (jenis === "akun") {
        if (!parsed.data.klienId) {
          return apiError("KLIEN_NOT_FOUND", 404);
        }
        const target = await getKlienById(parsed.data.klienId);
        if (!target) {
          return apiError("KLIEN_NOT_FOUND", 404);
        }
        klienId = target.id;
      } else if (jenis === "tarif" && parsed.data.klienId) {
        const target = await getKlienById(parsed.data.klienId);
        if (!target) {
          return apiError("KLIEN_NOT_FOUND", 404);
        }
        klienId = target.id;
      }
      const batchId = await startBatch(
        jenis,
        klienId,
        parsed.data.namaFile,
        parsed.data.total,
        user.id,
      );
      return apiOk({ batchId }, 201);
    }

    if (aksi === "chunk") {
      const parsed = chunkImporSchema.safeParse(body);
      if (!parsed.success) {
        return apiError("IMPOR_DATA_INVALID", 400);
      }
      const result = await chunkBatch(
        parsed.data.batchId,
        jenis,
        parsed.data.rows,
        user.id,
      );
      if (!result.ok) {
        if (result.kind === "notfound") {
          return apiError("IMPOR_BATCH_NOT_FOUND", 404);
        }
        if (result.kind === "state") {
          return apiError("IMPOR_BATCH_INVALID", 409);
        }
        if (result.kind === "duplicate") {
          return apiError("IMPOR_DUPLICATE", 409);
        }
        return apiError("IMPOR_DATA_INVALID", 400);
      }
      return apiOk({ inserted: result.count });
    }

    const parsed = batchImporSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("IMPOR_DATA_INVALID", 400);
    }

    if (aksi === "abort") {
      const result = await abortBatch(parsed.data.batchId, jenis);
      if (!result.ok) {
        if (result.kind === "notfound") {
          return apiError("IMPOR_BATCH_NOT_FOUND", 404);
        }
        return apiError("IMPOR_BATCH_INVALID", 409);
      }
      return apiOk({ deleted: result.deleted });
    }

    const result = await completeBatch(parsed.data.batchId, jenis);
    if (!result.ok) {
      if (result.kind === "notfound") {
        return apiError("IMPOR_BATCH_NOT_FOUND", 404);
      }
      return apiError("IMPOR_BATCH_INVALID", 409);
    }
    return apiOk({ inserted: result.count });
  } catch {
    return apiError("IMPOR_DATA_INVALID", 400);
  }
}

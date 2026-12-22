import { getCurrentUser } from "@/src/server/auth/session";
import { apiError, apiOk } from "@/src/server/api/response";
import {
  createTarif,
  listTarifFiltered,
  type TarifSortKey,
} from "@/src/server/tarif/service";
import { buatTarifSchema } from "@/src/server/tarif/validation";
import { getKlienById, isUuid } from "@/src/server/klien/service";

const SORT_KEYS: TarifSortKey[] = [
  "jenis",
  "klien",
  "tarifPersen",
  "berlakuDari",
  "berlakuSampai",
];

const JENIS_VALUES = [
  "pph21_tetap",
  "pph21_tidak_tetap",
  "pph21_tenaga_ahli",
  "pph22",
  "pph23",
  "pph25",
  "pph26",
  "pph4_2_final",
  "final_umkm",
  "pph_badan",
  "ptkp",
  "tarif_progresif_op",
];

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }
  const sp = new URL(request.url).searchParams;
  const klienParam = sp.get("klienId") ?? "";
  let klienFilter = "";
  if (klienParam === "global") {
    klienFilter = "global";
  } else if (klienParam) {
    if (!isUuid(klienParam)) {
      return apiError("KLIEN_NOT_FOUND", 404);
    }
    const klien = await getKlienById(klienParam);
    if (!klien) {
      return apiError("KLIEN_NOT_FOUND", 404);
    }
    klienFilter = klien.id;
  }
  const sortRaw = sp.get("sort") ?? "jenis";
  const sortKey = (SORT_KEYS.includes(sortRaw as TarifSortKey)
    ? sortRaw
    : "jenis") as TarifSortKey;
  const dir = sp.get("dir") === "desc" ? "desc" : "asc";
  const pageParsed = Number.parseInt(sp.get("page") ?? "1", 10);
  const page = Number.isFinite(pageParsed) && pageParsed >= 1 ? pageParsed : 1;
  const sizeParsed = Number.parseInt(sp.get("pageSize") ?? "10", 10);
  const pageSize =
    Number.isInteger(sizeParsed) && sizeParsed >= 1 && sizeParsed <= 2000
      ? sizeParsed
      : 10;
  const jenis = (sp.get("jenis") ?? "")
    .split(",")
    .filter((value) => JENIS_VALUES.includes(value));

  const result = await listTarifFiltered(klienFilter, {
    q: sp.get("q") ?? "",
    jenis,
    sortKey,
    dir,
    page,
    pageSize,
  });

  return apiOk({
    rows: result.rows,
    total: result.total,
    page: result.page,
    pageSize,
    totalPages: result.totalPages,
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("TARIF_INVALID_DATA", 400);
  }
  const parsed = buatTarifSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("TARIF_INVALID_DATA", 400);
  }
  const { klienId, ...input } = parsed.data;
  if (klienId) {
    const klien = await getKlienById(klienId);
    if (!klien) {
      return apiError("KLIEN_NOT_FOUND", 404);
    }
    if (!klien.aktif) {
      return apiError("KLIEN_NONAKTIF", 400);
    }
  }

  try {
    const result = await createTarif(klienId, input, user.id);
    if (!result.ok) {
      return apiError("TARIF_OVERLAP", 409);
    }
    return apiOk({ tarif: { id: result.id, klienId, ...input } }, 201);
  } catch {
    return apiError("TARIF_INVALID_DATA", 400);
  }
}

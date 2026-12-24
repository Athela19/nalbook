import { getCurrentUser } from "@/src/server/auth/session";
import { apiError, apiOk } from "@/src/server/api/response";
import {
  getKlienById,
  isUuid,
  listPeriodeFiltered,
  type PeriodeSortKey,
} from "@/src/server/klien/service";

const SORT_KEYS: PeriodeSortKey[] = ["nama", "klien", "mulai", "status"];
const STATUS_VALUES = ["draft", "review", "terkunci"];

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }
  const sp = new URL(request.url).searchParams;
  const klienParam = sp.get("klienId") ?? "";
  let klienFilter = "";
  if (klienParam) {
    if (!isUuid(klienParam)) {
      return apiError("KLIEN_NOT_FOUND", 404);
    }
    const klien = await getKlienById(klienParam);
    if (!klien) {
      return apiError("KLIEN_NOT_FOUND", 404);
    }
    klienFilter = klien.id;
  }
  const sortRaw = sp.get("sort") ?? "mulai";
  const sortKey = (SORT_KEYS.includes(sortRaw as PeriodeSortKey)
    ? sortRaw
    : "mulai") as PeriodeSortKey;
  const dir = sp.get("dir") === "desc" ? "desc" : "asc";
  const pageParsed = Number.parseInt(sp.get("page") ?? "1", 10);
  const page = Number.isFinite(pageParsed) && pageParsed >= 1 ? pageParsed : 1;
  const sizeParsed = Number.parseInt(sp.get("pageSize") ?? "10", 10);
  const pageSize =
    Number.isInteger(sizeParsed) && sizeParsed >= 1 && sizeParsed <= 2000
      ? sizeParsed
      : 10;
  const status = (sp.get("status") ?? "")
    .split(",")
    .filter((value) => STATUS_VALUES.includes(value));

  const result = await listPeriodeFiltered(klienFilter, {
    q: sp.get("q") ?? "",
    status,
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

import { getCurrentUser } from "@/src/server/auth/session";
import { apiError, apiOk } from "@/src/server/api/response";
import {
  listBarisLaporanFiltered,
  type BarisLaporanSortKey,
} from "@/src/server/barislaporan/service";
import { getKlienById, isUuid } from "@/src/server/klien/service";

const SORT_KEYS: BarisLaporanSortKey[] = [
  "jenis",
  "klien",
  "kode",
  "nama",
  "urutan",
  "perlakuan",
];

const JENIS_VALUES = ["nrc", "lr", "nrc_pajak", "lr_pajak"];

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
  const sortRaw = sp.get("sort") ?? "urutan";
  const sortKey = (SORT_KEYS.includes(sortRaw as BarisLaporanSortKey)
    ? sortRaw
    : "urutan") as BarisLaporanSortKey;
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

  const result = await listBarisLaporanFiltered(klienFilter, {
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

import { getCurrentUser } from "@/src/server/auth/session";
import { apiError, apiOk } from "@/src/server/api/response";
import {
  listAkunFiltered,
  type AkunSortKey,
} from "@/src/server/akun/service";
import { isUuid } from "@/src/server/klien/service";

const SORT_KEYS: AkunSortKey[] = [
  "kode",
  "nama",
  "klien",
  "tipe",
  "saldoNormal",
  "status",
];

const TIPE_VALUES = [
  "aset",
  "hutang",
  "modal",
  "pendapatan",
  "hpp",
  "biaya",
  "grup",
  "ikhtisar",
];

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }

  const sp = new URL(request.url).searchParams;
  const sortRaw = sp.get("sort") ?? "kode";
  const sortKey = (SORT_KEYS.includes(sortRaw as AkunSortKey)
    ? sortRaw
    : "kode") as AkunSortKey;
  const dir = sp.get("dir") === "desc" ? "desc" : "asc";
  const pageParsed = Number.parseInt(sp.get("page") ?? "1", 10);
  const page = Number.isFinite(pageParsed) && pageParsed >= 1 ? pageParsed : 1;
  const sizeParsed = Number.parseInt(sp.get("pageSize") ?? "10", 10);
  const pageSize =
    Number.isInteger(sizeParsed) && sizeParsed >= 1 && sizeParsed <= 2000
      ? sizeParsed
      : 10;
  const tipe = (sp.get("tipe") ?? "")
    .split(",")
    .filter((value) => TIPE_VALUES.includes(value));
  const status = (sp.get("status") ?? "")
    .split(",")
    .filter((value) => ["aktif", "nonaktif"].includes(value));
  const klienIdRaw = sp.get("klienId") ?? "";
  const klienId = klienIdRaw && isUuid(klienIdRaw) ? klienIdRaw : null;

  const result = await listAkunFiltered(klienId, {
    q: sp.get("q") ?? "",
    tipe,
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

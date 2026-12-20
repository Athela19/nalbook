import { getCurrentUser } from "@/src/server/auth/session";
import { apiError, apiOk } from "@/src/server/api/response";
import {
  createKlien,
  listKlienFiltered,
  type KlienSortKey,
} from "@/src/server/klien/service";
import { klienSchema } from "@/src/server/klien/validation";

const SORT_KEYS: KlienSortKey[] = [
  "nama",
  "jenisWp",
  "npwp",
  "bentukUsaha",
  "industri",
  "status",
];

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }

  const sp = new URL(request.url).searchParams;
  const sortRaw = sp.get("sort") ?? "nama";
  const sortKey = (SORT_KEYS.includes(sortRaw as KlienSortKey)
    ? sortRaw
    : "nama") as KlienSortKey;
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
    .filter((value) => ["badan", "orang_pribadi"].includes(value));
  const status = (sp.get("status") ?? "")
    .split(",")
    .filter((value) => ["aktif", "nonaktif"].includes(value));

  const result = await listKlienFiltered({
    q: sp.get("q") ?? "",
    jenis,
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

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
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
    const id = await createKlien(parsed.data, user.id);
    return apiOk({ klien: { id, ...parsed.data } }, 201);
  } catch {
    return apiError("KLIEN_INVALID_DATA", 400);
  }
}

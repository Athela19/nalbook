import { getCurrentUser } from "@/src/server/auth/session";
import { apiError, apiOk } from "@/src/server/api/response";
import {
  createAkun,
  listAkunFiltered,
  type AkunSortKey,
} from "@/src/server/akun/service";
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

  const sp = new URL(_request.url).searchParams;
  const SORT_KEYS: AkunSortKey[] = [
    "kode",
    "nama",
    "klien",
    "tipe",
    "saldoNormal",
    "status",
  ];
  const sortRaw = sp.get("sort") ?? "kode";
  const sortKey = (SORT_KEYS.includes(sortRaw as AkunSortKey)
    ? sortRaw
    : "kode") as AkunSortKey;
  const dir = sp.get("dir") === "desc" ? "desc" : "asc";
  const pageParsed = Number.parseInt(sp.get("page") ?? "1", 10);
  const page = Number.isFinite(pageParsed) && pageParsed >= 1 ? pageParsed : 1;
  const sizeParsed = Number.parseInt(sp.get("pageSize") ?? "10", 10);
  const pageSize = [10, 25, 50].includes(sizeParsed) ? sizeParsed : 10;
  const tipe = (sp.get("tipe") ?? "")
    .split(",")
    .filter((value) =>
      [
        "aset",
        "hutang",
        "modal",
        "pendapatan",
        "hpp",
        "biaya",
        "grup",
        "ikhtisar",
      ].includes(value),
    );
  const status = (sp.get("status") ?? "")
    .split(",")
    .filter((value) => ["aktif", "nonaktif"].includes(value));

  const result = await listAkunFiltered(klien.id, {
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
  if (!klien.aktif) {
    return apiError("KLIEN_NONAKTIF", 400);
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

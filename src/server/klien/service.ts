import { asc, desc, eq, ilike, inArray, or, and, type SQL } from "drizzle-orm";
import { db } from "../db/client";
import { klien, periodeBuku, type Klien, type PeriodeBuku } from "../db/schema";
import type { klienSchema, periodeSchema } from "./validation";
import type { z } from "zod";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

export async function getKlienById(id: string): Promise<Klien | null> {
  if (!isUuid(id)) {
    return null;
  }
  const [row] = await db
    .select()
    .from(klien)
    .where(eq(klien.id, id))
    .limit(1);
  return row ?? null;
}

export async function createKlien(
  input: z.infer<typeof klienSchema>,
  userId: string,
): Promise<string> {
  const [row] = await db
    .insert(klien)
    .values({ ...input, createdBy: userId, updatedBy: userId })
    .returning({ id: klien.id });
  return row.id;
}

export async function updateKlien(
  id: string,
  input: z.infer<typeof klienSchema>,
  userId: string,
): Promise<void> {
  const { aktif, ...rest } = input;
  await db
    .update(klien)
    .set({
      ...rest,
      ...(aktif !== undefined ? { aktif } : {}),
      updatedBy: userId,
    })
    .where(eq(klien.id, id));
}

export async function deleteKlien(id: string): Promise<void> {
  await db.delete(klien).where(eq(klien.id, id));
}

export async function listPeriode(klienId: string): Promise<PeriodeBuku[]> {
  if (!isUuid(klienId)) {
    return [];
  }
  return db
    .select()
    .from(periodeBuku)
    .where(eq(periodeBuku.klienId, klienId))
    .orderBy(asc(periodeBuku.tanggalMulai));
}

export async function createPeriode(
  klienId: string,
  input: z.infer<typeof periodeSchema>,
  userId: string,
): Promise<string> {
  const [row] = await db
    .insert(periodeBuku)
    .values({
      klienId,
      nama: input.nama,
      tanggalMulai: input.tanggalMulai,
      tanggalAkhir: input.tanggalAkhir,
      createdBy: userId,
      updatedBy: userId,
    })
    .returning({ id: periodeBuku.id });
  return row.id;
}

export type KlienSortKey =
  | "nama"
  | "jenisWp"
  | "npwp"
  | "bentukUsaha"
  | "industri"
  | "status";

export interface ListKlienParams {
  q: string;
  jenis: string[];
  status: string[];
  sortKey: KlienSortKey;
  dir: "asc" | "desc";
  page: number;
  pageSize: number;
}

export interface ListKlienResult {
  rows: Klien[];
  total: number;
  page: number;
  totalPages: number;
}

const sortColumns = {
  nama: klien.nama,
  jenisWp: klien.jenisWp,
  npwp: klien.npwp,
  bentukUsaha: klien.bentukUsaha,
  industri: klien.industri,
  status: klien.aktif,
} as const;

export async function listKlienFiltered(
  params: ListKlienParams,
): Promise<ListKlienResult> {
  const conditions: SQL[] = [];

  if (params.q) {
    const pattern = `%${params.q
      .replaceAll("\\", "\\\\")
      .replaceAll("%", "\\%")
      .replaceAll("_", "\\_")}%`;
    const searchCondition = or(
      ilike(klien.nama, pattern),
      ilike(klien.npwp, pattern),
      ilike(klien.bentukUsaha, pattern),
      ilike(klien.industri, pattern),
    );
    if (searchCondition) {
      conditions.push(searchCondition);
    }
  }

  if (params.jenis.length > 0) {
    conditions.push(inArray(klien.jenisWp, params.jenis));
  }

  if (params.status.length === 1) {
    conditions.push(eq(klien.aktif, params.status[0] === "aktif"));
  }

  const where =
    conditions.length > 0 ? and(...conditions) : undefined;
  const total = await db.$count(klien, where);
  const totalPages = Math.max(1, Math.ceil(total / params.pageSize));
  const page = Math.min(Math.max(1, params.page), totalPages);
  const column = sortColumns[params.sortKey];
  const rows = await db
    .select()
    .from(klien)
    .where(where)
    .orderBy(params.dir === "asc" ? asc(column) : desc(column))
    .limit(params.pageSize)
    .offset((page - 1) * params.pageSize);

  return { rows, total, page, totalPages };
}

import { asc, desc, eq, ilike, inArray, notInArray, or, and, sql, type SQL } from "drizzle-orm";
import { db } from "../db/client";
import {
  akun,
  klien,
  periodeBuku,
  saldoAwalAkun,
  type Klien,
  type PeriodeBuku,
} from "../db/schema";
import type { klienSchema, periodeSchema, saldoAwalSchema } from "./validation";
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

export type PeriodeSortKey = "nama" | "klien" | "mulai" | "status";

export interface PeriodeListRow {
  id: string;
  klienId: string;
  klienNama: string | null;
  nama: string;
  tanggalMulai: string;
  tanggalAkhir: string;
  status: string;
}

const periodeSortColumns = {
  nama: periodeBuku.nama,
  klien: klien.nama,
  mulai: periodeBuku.tanggalMulai,
  status: periodeBuku.status,
} as const;

export async function listPeriodeFiltered(
  klienFilter: string,
  params: {
    q: string;
    status: string[];
    sortKey: PeriodeSortKey;
    dir: "asc" | "desc";
    page: number;
    pageSize: number;
  },
): Promise<{ rows: PeriodeListRow[]; total: number; page: number; totalPages: number }> {
  const conditions: SQL[] = [];
  if (klienFilter) {
    conditions.push(eq(periodeBuku.klienId, klienFilter));
  } else {
    conditions.push(eq(klien.aktif, true));
  }
  if (params.q) {
    const pattern = `%${params.q.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_")}%`;
    const searchCondition = or(ilike(periodeBuku.nama, pattern), ilike(klien.nama, pattern));
    if (searchCondition) {
      conditions.push(searchCondition);
    }
  }
  if (params.status.length > 0) {
    conditions.push(inArray(periodeBuku.status, params.status));
  }
  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const [countRow] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(periodeBuku)
    .leftJoin(klien, eq(periodeBuku.klienId, klien.id))
    .where(where);
  const total = countRow.value;
  const totalPages = Math.max(1, Math.ceil(total / params.pageSize));
  const page = Math.min(Math.max(1, params.page), totalPages);
  const column = periodeSortColumns[params.sortKey];
  const rows = await db
    .select({
      id: periodeBuku.id,
      klienId: periodeBuku.klienId,
      klienNama: klien.nama,
      nama: periodeBuku.nama,
      tanggalMulai: periodeBuku.tanggalMulai,
      tanggalAkhir: periodeBuku.tanggalAkhir,
      status: periodeBuku.status,
    })
    .from(periodeBuku)
    .leftJoin(klien, eq(periodeBuku.klienId, klien.id))
    .where(where)
    .orderBy(params.dir === "asc" ? asc(column) : desc(column), asc(periodeBuku.tanggalMulai))
    .limit(params.pageSize)
    .offset((page - 1) * params.pageSize);
  return { rows, total, page, totalPages };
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

export async function getPeriodeById(
  klienId: string,
  periodeId: string,
): Promise<PeriodeBuku | null> {
  if (!isUuid(klienId) || !isUuid(periodeId)) {
    return null;
  }
  const [row] = await db
    .select()
    .from(periodeBuku)
    .where(and(eq(periodeBuku.id, periodeId), eq(periodeBuku.klienId, klienId)))
    .limit(1);
  return row ?? null;
}

export async function updatePeriode(
  klienId: string,
  periodeId: string,
  input: z.infer<typeof periodeSchema>,
  userId: string,
): Promise<void> {
  await db
    .update(periodeBuku)
    .set({
      nama: input.nama,
      tanggalMulai: input.tanggalMulai,
      tanggalAkhir: input.tanggalAkhir,
      updatedBy: userId,
    })
    .where(
      and(eq(periodeBuku.id, periodeId), eq(periodeBuku.klienId, klienId)),
    );
}

export async function deletePeriode(
  klienId: string,
  periodeId: string,
): Promise<void> {
  await db
    .delete(periodeBuku)
    .where(
      and(eq(periodeBuku.id, periodeId), eq(periodeBuku.klienId, klienId)),
    );
}

export type KlienSortKey =
  | "nama"
  | "jenisWp"
  | "npwp"
  | "bentukUsaha"
  | "industri"
  | "status";

interface ListKlienParams {
  q: string;
  jenis: string[];
  status: string[];
  sortKey: KlienSortKey;
  dir: "asc" | "desc";
  page: number;
  pageSize: number;
}

interface ListKlienResult {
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

export interface SaldoAwalBaris {
  akunId: string;
  kode: string;
  nama: string;
  tipe: string;
  debet: string;
  kredit: string;
}

type SaldoAwalInput = z.infer<typeof saldoAwalSchema>["baris"][number];

export type SimpanSaldoAwalResult =
  | { ok: true; totalDebet: string; totalKredit: string; tersimpan: number }
  | { ok: false; kind: "periode" | "akun" | "seimbang" };

function keSen(nominal: string): bigint {
  const [utuh, desimal = ""] = nominal.split(".");
  return BigInt(utuh) * BigInt(100) + BigInt((desimal + "00").slice(0, 2));
}

function dariSen(sen: bigint): string {
  return `${sen / BigInt(100)}.${String(sen % BigInt(100)).padStart(2, "0")}`;
}

async function periodeMilikKlien(
  klienId: string,
  periodeId: string,
): Promise<boolean> {
  if (!isUuid(klienId) || !isUuid(periodeId)) {
    return false;
  }
  const [row] = await db
    .select({ id: periodeBuku.id })
    .from(periodeBuku)
    .where(and(eq(periodeBuku.id, periodeId), eq(periodeBuku.klienId, klienId)))
    .limit(1);
  return Boolean(row);
}

export async function listSaldoAwal(
  klienId: string,
  periodeId: string,
): Promise<SaldoAwalBaris[] | null> {
  if (!(await periodeMilikKlien(klienId, periodeId))) {
    return null;
  }
  const rows = await db
    .select({
      akunId: akun.id,
      kode: akun.kode,
      nama: akun.nama,
      tipe: akun.tipe,
      debet: saldoAwalAkun.debet,
      kredit: saldoAwalAkun.kredit,
    })
    .from(akun)
    .leftJoin(
      saldoAwalAkun,
      and(
        eq(saldoAwalAkun.akunId, akun.id),
        eq(saldoAwalAkun.periodeId, periodeId),
      ),
    )
    .where(
      and(
        eq(akun.klienId, klienId),
        notInArray(akun.tipe, ["grup", "ikhtisar"]),
      ),
    )
    .orderBy(asc(akun.kode));
  return rows.map((row) => ({
    akunId: row.akunId,
    kode: row.kode,
    nama: row.nama,
    tipe: row.tipe,
    debet: row.debet ?? "0",
    kredit: row.kredit ?? "0",
  }));
}

export async function simpanSaldoAwal(
  klienId: string,
  periodeId: string,
  baris: SaldoAwalInput[],
): Promise<SimpanSaldoAwalResult> {
  if (!(await periodeMilikKlien(klienId, periodeId))) {
    return { ok: false, kind: "periode" };
  }
  const ids = [...new Set(baris.map((row) => row.akunId))];
  const akunRows = ids.length
    ? await db
        .select({ id: akun.id, tipe: akun.tipe })
        .from(akun)
        .where(and(eq(akun.klienId, klienId), inArray(akun.id, ids)))
    : [];
  const validIds = new Set(
    akunRows
      .filter((row) => row.tipe !== "grup" && row.tipe !== "ikhtisar")
      .map((row) => row.id),
  );
  if (ids.some((id) => !validIds.has(id))) {
    return { ok: false, kind: "akun" };
  }

  let totalDebet = BigInt(0);
  let totalKredit = BigInt(0);
  const tersimpan: { akunId: string; debet: string; kredit: string }[] = [];
  for (const row of baris) {
    const debet = keSen(row.debet);
    const kredit = keSen(row.kredit);
    totalDebet += debet;
    totalKredit += kredit;
    if (debet > BigInt(0) || kredit > BigInt(0)) {
      tersimpan.push({
        akunId: row.akunId,
        debet: dariSen(debet),
        kredit: dariSen(kredit),
      });
    }
  }
  if (totalDebet !== totalKredit) {
    return { ok: false, kind: "seimbang" };
  }

  await db.transaction(async (tx) => {
    await tx
      .delete(saldoAwalAkun)
      .where(eq(saldoAwalAkun.periodeId, periodeId));
    if (tersimpan.length > 0) {
      await tx.insert(saldoAwalAkun).values(
        tersimpan.map((row) => ({ periodeId, ...row })),
      );
    }
  });

  return {
    ok: true,
    totalDebet: dariSen(totalDebet),
    totalKredit: dariSen(totalKredit),
    tersimpan: tersimpan.length,
  };
}

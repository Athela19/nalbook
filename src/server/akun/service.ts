import {
  and,
  asc,
  desc,
  eq,
  ilike,
  inArray,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "../db/client";
import { akun, barisLaporan, klien as klienTable } from "../db/schema";
import { isUuid } from "../klien/service";
import { salinTemplateBarisLaporan } from "../barislaporan/service";
import { TEMPLATE_AKUN_GARMEN } from "./template";
import type { akunSchema } from "./validation";
import type { z } from "zod";

type Akun = typeof akun.$inferSelect;

type AkunInput = z.infer<typeof akunSchema>;

interface AkunListRow extends Akun {
  klienNama: string | null;
  indukKode: string | null;
  indukNama: string | null;
}

export type AkunSortKey =
  | "kode"
  | "nama"
  | "klien"
  | "tipe"
  | "saldoNormal"
  | "status";

interface ListAkunParams {
  q: string;
  tipe: string[];
  status: string[];
  sortKey: AkunSortKey;
  dir: "asc" | "desc";
  page: number;
  pageSize: number;
}

interface ListAkunResult {
  rows: AkunListRow[];
  total: number;
  page: number;
  totalPages: number;
}

const sortColumns = {
  kode: akun.kode,
  nama: akun.nama,
  klien: klienTable.nama,
  tipe: akun.tipe,
  saldoNormal: akun.saldoNormal,
  status: akun.aktif,
} as const;

export async function listAkunFiltered(
  klienId: string | null,
  params: ListAkunParams,
): Promise<ListAkunResult> {
  const empty: ListAkunResult = { rows: [], total: 0, page: 1, totalPages: 1 };
  if (klienId !== null && !isUuid(klienId)) {
    return empty;
  }

  const conditions: SQL[] = [
    eq(klienTable.aktif, true),
    ...(klienId ? [eq(akun.klienId, klienId)] : []),
  ];

  if (params.q) {
    const pattern = `%${params.q
      .replaceAll("\\", "\\\\")
      .replaceAll("%", "\\%")
      .replaceAll("_", "\\_")}%`;
    const searchCondition = or(
      ilike(akun.kode, pattern),
      ilike(akun.nama, pattern),
    );
    if (searchCondition) {
      conditions.push(searchCondition);
    }
  }

  if (params.tipe.length > 0) {
    conditions.push(inArray(akun.tipe, params.tipe));
  }

  if (params.status.length === 1) {
    conditions.push(eq(akun.aktif, params.status[0] === "aktif"));
  }

  const where = and(...conditions);
  const [countRow] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(akun)
    .leftJoin(klienTable, eq(akun.klienId, klienTable.id))
    .where(where);
  const total = countRow.value;
  const totalPages = Math.max(1, Math.ceil(total / params.pageSize));
  const page = Math.min(Math.max(1, params.page), totalPages);
  const column = sortColumns[params.sortKey];
  const indukAkun = alias(akun, "indukAkun");
  const rows = await db
    .select({
      id: akun.id,
      klienId: akun.klienId,
      kode: akun.kode,
      nama: akun.nama,
      tipe: akun.tipe,
      saldoNormal: akun.saldoNormal,
      indukId: akun.indukId,
      aktif: akun.aktif,
      batchImporId: akun.batchImporId,
      barisNrcId: akun.barisNrcId,
      barisLrId: akun.barisLrId,
      barisNrcPajakId: akun.barisNrcPajakId,
      barisLrPajakId: akun.barisLrPajakId,
      createdBy: akun.createdBy,
      updatedBy: akun.updatedBy,
      createdAt: akun.createdAt,
      updatedAt: akun.updatedAt,
      klienNama: klienTable.nama,
      indukKode: indukAkun.kode,
      indukNama: indukAkun.nama,
    })
    .from(akun)
    .leftJoin(klienTable, eq(akun.klienId, klienTable.id))
    .leftJoin(indukAkun, eq(akun.indukId, indukAkun.id))
    .where(where)
    .orderBy(params.dir === "asc" ? asc(column) : desc(column))
    .limit(params.pageSize)
    .offset((page - 1) * params.pageSize);

  return { rows, total, page, totalPages };
}

export async function getAkunById(
  klienId: string,
  akunId: string,
): Promise<Akun | null> {
  if (!isUuid(klienId) || !isUuid(akunId)) {
    return null;
  }
  const [row] = await db
    .select()
    .from(akun)
    .where(and(eq(akun.id, akunId), eq(akun.klienId, klienId)))
    .limit(1);
  return row ?? null;
}

async function isValidInduk(
  klienId: string,
  indukId: string | undefined,
  akunId?: string,
): Promise<boolean> {
  if (!indukId) {
    return true;
  }
  if (!isUuid(indukId) || indukId === akunId) {
    return false;
  }
  const visited = new Set<string>();
  let currentId: string | undefined = indukId;
  while (currentId) {
    if (currentId === akunId || visited.has(currentId)) {
      return false;
    }
    visited.add(currentId);
    const [row] = await db
      .select()
      .from(akun)
      .where(and(eq(akun.id, currentId), eq(akun.klienId, klienId)))
      .limit(1);
    if (!row) {
      return false;
    }
    currentId = row.indukId ?? undefined;
  }
  return true;
}

async function isValidPemetaan(
  klienId: string,
  input: AkunInput,
): Promise<boolean> {
  const checks: [string | undefined, string][] = [
    [input.barisNrcId, "nrc"],
    [input.barisLrId, "lr"],
    [input.barisNrcPajakId, "nrc_pajak"],
    [input.barisLrPajakId, "lr_pajak"],
  ];
  for (const [id, jenis] of checks) {
    if (!id) {
      continue;
    }
    if (!isUuid(id)) {
      return false;
    }
    const [row] = await db
      .select({ id: barisLaporan.id })
      .from(barisLaporan)
      .where(
        and(
          eq(barisLaporan.id, id),
          eq(barisLaporan.klienId, klienId),
          eq(barisLaporan.jenis, jenis),
        ),
      )
      .limit(1);
    if (!row) {
      return false;
    }
  }
  return true;
}

export async function createAkun(
  klienId: string,
  input: AkunInput,
  userId: string,
): Promise<string | null> {
  if (!(await isValidInduk(klienId, input.indukId))) {
    return null;
  }
  if (!(await isValidPemetaan(klienId, input))) {
    return null;
  }
  const [row] = await db
    .insert(akun)
    .values({
      klienId,
      kode: input.kode,
      nama: input.nama,
      tipe: input.tipe,
      saldoNormal: input.saldoNormal ?? null,
      indukId: input.indukId ?? null,
      barisNrcId: input.barisNrcId ?? null,
      barisLrId: input.barisLrId ?? null,
      barisNrcPajakId: input.barisNrcPajakId ?? null,
      barisLrPajakId: input.barisLrPajakId ?? null,
      aktif: input.aktif ?? true,
      createdBy: userId,
      updatedBy: userId,
    })
    .returning({ id: akun.id });
  return row.id;
}

export async function updateAkun(
  klienId: string,
  akunId: string,
  input: AkunInput,
  userId: string,
): Promise<boolean> {
  if (!(await isValidInduk(klienId, input.indukId, akunId))) {
    return false;
  }
  if (!(await isValidPemetaan(klienId, input))) {
    return false;
  }
  await db
    .update(akun)
    .set({
      kode: input.kode,
      nama: input.nama,
      tipe: input.tipe,
      saldoNormal: input.saldoNormal ?? null,
      indukId: input.indukId ?? null,
      barisNrcId: input.barisNrcId ?? null,
      barisLrId: input.barisLrId ?? null,
      barisNrcPajakId: input.barisNrcPajakId ?? null,
      barisLrPajakId: input.barisLrPajakId ?? null,
      aktif: input.aktif ?? true,
      updatedBy: userId,
    })
    .where(and(eq(akun.id, akunId), eq(akun.klienId, klienId)));
  return true;
}

export async function deleteAkun(
  klienId: string,
  akunId: string,
): Promise<void> {
  await db
    .delete(akun)
    .where(and(eq(akun.id, akunId), eq(akun.klienId, klienId)));
}

export async function salinTemplateGarmen(
  klienId: string,
  userId: string,
): Promise<{ dibuat: number; dilewati: number }> {
  const [barisPertama] = await db
    .select({ id: barisLaporan.id })
    .from(barisLaporan)
    .where(eq(barisLaporan.klienId, klienId))
    .limit(1);
  if (!barisPertama) {
    await salinTemplateBarisLaporan(klienId, userId);
  }

  const existingAkun = await db
    .select({ id: akun.id, kode: akun.kode })
    .from(akun)
    .where(eq(akun.klienId, klienId));
  const idByKode = new Map(existingAkun.map((row) => [row.kode, row.id]));

  const barisRows = await db
    .select({
      id: barisLaporan.id,
      jenis: barisLaporan.jenis,
      kode: barisLaporan.kode,
    })
    .from(barisLaporan)
    .where(eq(barisLaporan.klienId, klienId));
  const barisIdByJenisKode = new Map(
    barisRows.map((row) => [`${row.jenis}:${row.kode}`, row.id]),
  );

  const baru = TEMPLATE_AKUN_GARMEN.filter((row) => !idByKode.has(row.kode)).sort(
    (a, b) =>
      a.kode.split(".").length - b.kode.split(".").length ||
      a.kode.localeCompare(b.kode),
  );

  await db.transaction(async (tx) => {
    for (const row of baru) {
      const barisId = (jenis: string, kode: string | null) =>
        kode ? (barisIdByJenisKode.get(`${jenis}:${kode}`) ?? null) : null;
      const [inserted] = await tx
        .insert(akun)
        .values({
          klienId,
          kode: row.kode,
          nama: row.nama,
          tipe: row.tipe,
          saldoNormal: row.saldoNormal,
          indukId: row.indukKode ? (idByKode.get(row.indukKode) ?? null) : null,
          barisNrcId: barisId("nrc", row.barisNrc),
          barisLrId: barisId("lr", row.barisLr),
          barisNrcPajakId: barisId("nrc_pajak", row.barisNrcPajak),
          barisLrPajakId: barisId("lr_pajak", row.barisLrPajak),
          aktif: true,
          createdBy: userId,
          updatedBy: userId,
        })
        .returning({ id: akun.id });
      idByKode.set(row.kode, inserted.id);
    }
  });

  return {
    dibuat: baru.length,
    dilewati: TEMPLATE_AKUN_GARMEN.length - baru.length,
  };
}

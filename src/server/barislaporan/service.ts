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
import { barisLaporan, klien as klienTable } from "../db/schema";
import { isUuid } from "../klien/service";
import { TEMPLATE_BARIS_LAPORAN, type BarisLaporanJenis } from "./template";
import type { barisLaporanSchema } from "./validation";
import type { z } from "zod";

type BarisLaporanInput = z.infer<typeof barisLaporanSchema>;

type BarisLaporan = typeof barisLaporan.$inferSelect;

export async function listBarisLaporan(
  klienId: string,
  jenis?: string,
): Promise<BarisLaporan[]> {
  if (!isUuid(klienId)) {
    return [];
  }
  const conditions = [eq(barisLaporan.klienId, klienId)];
  if (
    jenis === "nrc" ||
    jenis === "lr" ||
    jenis === "nrc_pajak" ||
    jenis === "lr_pajak"
  ) {
    conditions.push(eq(barisLaporan.jenis, jenis));
  }
  return db
    .select()
    .from(barisLaporan)
    .where(and(...conditions))
    .orderBy(asc(barisLaporan.jenis), asc(barisLaporan.urutan), asc(barisLaporan.kode));
}

async function indukValid(
  klienId: string,
  jenis: BarisLaporanJenis,
  indukId: string | undefined,
): Promise<boolean> {
  if (!indukId) {
    return true;
  }
  if (!isUuid(indukId)) {
    return false;
  }
  const [row] = await db
    .select({ id: barisLaporan.id })
    .from(barisLaporan)
    .where(
      and(
        eq(barisLaporan.id, indukId),
        eq(barisLaporan.klienId, klienId),
        eq(barisLaporan.jenis, jenis),
      ),
    )
    .limit(1);
  return Boolean(row);
}

export async function createBarisLaporan(
  klienId: string,
  input: BarisLaporanInput,
  userId: string,
): Promise<string | null> {
  if (!(await indukValid(klienId, input.jenis, input.indukId))) {
    return null;
  }
  const [row] = await db
    .insert(barisLaporan)
    .values({
      klienId,
      jenis: input.jenis,
      kode: input.kode,
      nama: input.nama,
      urutan: input.urutan,
      perlakuan: input.perlakuan,
      indukId: input.indukId ?? null,
      createdBy: userId,
      updatedBy: userId,
    })
    .returning({ id: barisLaporan.id });
  return row.id;
}

export type BarisLaporanSortKey =
  | "jenis"
  | "klien"
  | "kode"
  | "nama"
  | "urutan"
  | "perlakuan";

interface ListBarisLaporanParams {
  q: string;
  jenis: string[];
  sortKey: BarisLaporanSortKey;
  dir: "asc" | "desc";
  page: number;
  pageSize: number;
}

export interface BarisLaporanListRow extends BarisLaporan {
  klienNama: string | null;
  indukKode: string | null;
}

interface ListBarisLaporanResult {
  rows: BarisLaporanListRow[];
  total: number;
  page: number;
  totalPages: number;
}

const sortColumns = {
  jenis: barisLaporan.jenis,
  klien: klienTable.nama,
  kode: barisLaporan.kode,
  nama: barisLaporan.nama,
  urutan: barisLaporan.urutan,
  perlakuan: barisLaporan.perlakuan,
} as const;

export async function listBarisLaporanFiltered(
  klienFilter: string,
  params: ListBarisLaporanParams,
): Promise<ListBarisLaporanResult> {
  const conditions: SQL[] = [];
  if (klienFilter) {
    conditions.push(eq(barisLaporan.klienId, klienFilter));
  } else {
    conditions.push(eq(klienTable.aktif, true));
  }

  if (params.q) {
    const pattern = `%${params.q
      .replaceAll("\\", "\\\\")
      .replaceAll("%", "\\%")
      .replaceAll("_", "\\_")}%`;
    const searchCondition = or(
      ilike(barisLaporan.kode, pattern),
      ilike(barisLaporan.nama, pattern),
      ilike(klienTable.nama, pattern),
    );
    if (searchCondition) {
      conditions.push(searchCondition);
    }
  }

  if (params.jenis.length > 0) {
    conditions.push(inArray(barisLaporan.jenis, params.jenis));
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const [countRow] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(barisLaporan)
    .leftJoin(klienTable, eq(barisLaporan.klienId, klienTable.id))
    .where(where);
  const total = countRow.value;
  const totalPages = Math.max(1, Math.ceil(total / params.pageSize));
  const page = Math.min(Math.max(1, params.page), totalPages);
  const column = sortColumns[params.sortKey];
  const indukBaris = alias(barisLaporan, "indukBaris");
  const rows = await db
    .select({
      id: barisLaporan.id,
      klienId: barisLaporan.klienId,
      jenis: barisLaporan.jenis,
      kode: barisLaporan.kode,
      nama: barisLaporan.nama,
      urutan: barisLaporan.urutan,
      indukId: barisLaporan.indukId,
      perlakuan: barisLaporan.perlakuan,
      createdBy: barisLaporan.createdBy,
      updatedBy: barisLaporan.updatedBy,
      createdAt: barisLaporan.createdAt,
      updatedAt: barisLaporan.updatedAt,
      klienNama: klienTable.nama,
      indukKode: indukBaris.kode,
    })
    .from(barisLaporan)
    .leftJoin(klienTable, eq(barisLaporan.klienId, klienTable.id))
    .leftJoin(indukBaris, eq(barisLaporan.indukId, indukBaris.id))
    .where(where)
    .orderBy(
      params.dir === "asc" ? asc(column) : desc(column),
      asc(barisLaporan.jenis),
      asc(barisLaporan.urutan),
      asc(barisLaporan.kode),
    )
    .limit(params.pageSize)
    .offset((page - 1) * params.pageSize);

  return { rows, total, page, totalPages };
}

export async function getBarisLaporanById(
  klienId: string,
  barisId: string,
): Promise<BarisLaporan | null> {
  if (!isUuid(klienId) || !isUuid(barisId)) {
    return null;
  }
  const [row] = await db
    .select()
    .from(barisLaporan)
    .where(
      and(eq(barisLaporan.id, barisId), eq(barisLaporan.klienId, klienId)),
    )
    .limit(1);
  return row ?? null;
}

async function indukBukanKeturunan(
  klienId: string,
  jenis: BarisLaporanJenis,
  barisId: string,
  indukId: string | undefined,
): Promise<boolean> {
  if (!indukId) {
    return true;
  }
  if (indukId === barisId) {
    return false;
  }
  const [induk] = await db
    .select({ indukId: barisLaporan.indukId })
    .from(barisLaporan)
    .where(
      and(
        eq(barisLaporan.id, indukId),
        eq(barisLaporan.klienId, klienId),
        eq(barisLaporan.jenis, jenis),
      ),
    )
    .limit(1);
  if (!induk) {
    return false;
  }
  const visited = new Set<string>([indukId]);
  let currentIndukId = induk.indukId;
  while (currentIndukId) {
    if (currentIndukId === barisId || visited.has(currentIndukId)) {
      return false;
    }
    visited.add(currentIndukId);
    const [ancestor] = await db
      .select({ indukId: barisLaporan.indukId })
      .from(barisLaporan)
      .where(
        and(
          eq(barisLaporan.id, currentIndukId),
          eq(barisLaporan.klienId, klienId),
          eq(barisLaporan.jenis, jenis),
        ),
      )
      .limit(1);
    if (!ancestor) {
      return false;
    }
    currentIndukId = ancestor.indukId;
  }
  return true;
}

export async function updateBarisLaporan(
  klienId: string,
  barisId: string,
  input: BarisLaporanInput,
  userId: string,
): Promise<boolean> {
  if (!(await indukValid(klienId, input.jenis, input.indukId))) {
    return false;
  }
  if (
    !(await indukBukanKeturunan(klienId, input.jenis, barisId, input.indukId))
  ) {
    return false;
  }
  await db
    .update(barisLaporan)
    .set({
      jenis: input.jenis,
      kode: input.kode,
      nama: input.nama,
      urutan: input.urutan,
      perlakuan: input.perlakuan,
      indukId: input.indukId ?? null,
      updatedBy: userId,
    })
    .where(
      and(eq(barisLaporan.id, barisId), eq(barisLaporan.klienId, klienId)),
    );
  return true;
}

export async function deleteBarisLaporan(
  klienId: string,
  barisId: string,
): Promise<void> {
  await db
    .delete(barisLaporan)
    .where(
      and(eq(barisLaporan.id, barisId), eq(barisLaporan.klienId, klienId)),
    );
}

export async function salinTemplateBarisLaporan(
  klienId: string,
  userId: string,
): Promise<{ dibuat: number; dilewati: number }> {
  const existing = await db
    .select({ jenis: barisLaporan.jenis, kode: barisLaporan.kode })
    .from(barisLaporan)
    .where(eq(barisLaporan.klienId, klienId));
  const existingKeys = new Set(
    existing.map((row) => `${row.jenis}:${row.kode}`),
  );
  const baru = TEMPLATE_BARIS_LAPORAN.filter(
    (row) => !existingKeys.has(`${row.jenis}:${row.kode}`),
  );
  if (baru.length > 0) {
    await db.insert(barisLaporan).values(
      baru.map((row) => ({
        klienId,
        jenis: row.jenis,
        kode: row.kode,
        nama: row.nama,
        urutan: row.urutan,
        perlakuan: row.perlakuan,
        createdBy: userId,
        updatedBy: userId,
      })),
    );
  }
  return { dibuat: baru.length, dilewati: TEMPLATE_BARIS_LAPORAN.length - baru.length };
}

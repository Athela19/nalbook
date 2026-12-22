import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNull,
  lte,
  ne,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { db } from "../db/client";
import { klien as klienTable, tarifPajak } from "../db/schema";
import type { tarifSchema } from "./validation";
import type { z } from "zod";

type TarifInput = z.infer<typeof tarifSchema>;

export type Tarif = typeof tarifPajak.$inferSelect;

export type TarifResult =
  | { ok: true; id: string }
  | { ok: false; kind: "overlap" };

export type TarifSortKey =
  | "jenis"
  | "klien"
  | "tarifPersen"
  | "berlakuDari"
  | "berlakuSampai";

interface ListTarifParams {
  q: string;
  jenis: string[];
  sortKey: TarifSortKey;
  dir: "asc" | "desc";
  page: number;
  pageSize: number;
}

export interface TarifListRow extends Tarif {
  klienNama: string | null;
}

interface ListTarifResult {
  rows: TarifListRow[];
  total: number;
  page: number;
  totalPages: number;
}

const sortColumns = {
  jenis: tarifPajak.jenis,
  klien: klienTable.nama,
  tarifPersen: tarifPajak.tarifPersen,
  berlakuDari: tarifPajak.berlakuDari,
  berlakuSampai: tarifPajak.berlakuSampai,
} as const;

export async function listTarifFiltered(
  klienFilter: string,
  params: ListTarifParams,
): Promise<ListTarifResult> {
  const conditions: SQL[] = [];
  if (klienFilter === "global") {
    conditions.push(isNull(tarifPajak.klienId));
  } else if (klienFilter) {
    conditions.push(eq(tarifPajak.klienId, klienFilter));
  } else {
    conditions.push(
      or(
        isNull(tarifPajak.klienId),
        eq(klienTable.aktif, true),
      ) as SQL,
    );
  }

  if (params.q) {
    const pattern = `%${params.q
      .replaceAll("\\", "\\\\")
      .replaceAll("%", "\\%")
      .replaceAll("_", "\\_")}%`;
    const searchCondition = or(
      ilike(tarifPajak.jenis, pattern),
      ilike(klienTable.nama, pattern),
    );
    if (searchCondition) {
      conditions.push(searchCondition);
    }
  }

  if (params.jenis.length > 0) {
    conditions.push(inArray(tarifPajak.jenis, params.jenis));
  }

  const where = and(...conditions);
  const [countRow] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(tarifPajak)
    .leftJoin(klienTable, eq(tarifPajak.klienId, klienTable.id))
    .where(where);
  const total = countRow.value;
  const totalPages = Math.max(1, Math.ceil(total / params.pageSize));
  const page = Math.min(Math.max(1, params.page), totalPages);
  const column = sortColumns[params.sortKey];
  const rows = await db
    .select({
      id: tarifPajak.id,
      klienId: tarifPajak.klienId,
      jenis: tarifPajak.jenis,
      berlakuDari: tarifPajak.berlakuDari,
      berlakuSampai: tarifPajak.berlakuSampai,
      tarifPersen: tarifPajak.tarifPersen,
      parameter: tarifPajak.parameter,
      batchImporId: tarifPajak.batchImporId,
      createdBy: tarifPajak.createdBy,
      updatedBy: tarifPajak.updatedBy,
      createdAt: tarifPajak.createdAt,
      updatedAt: tarifPajak.updatedAt,
      klienNama: klienTable.nama,
    })
    .from(tarifPajak)
    .leftJoin(klienTable, eq(tarifPajak.klienId, klienTable.id))
    .where(where)
    .orderBy(
      params.dir === "asc" ? asc(column) : desc(column),
      asc(tarifPajak.jenis),
      asc(tarifPajak.berlakuDari),
    )
    .limit(params.pageSize)
    .offset((page - 1) * params.pageSize);

  return { rows, total, page, totalPages };
}

export async function getTarifById(id: string): Promise<Tarif | null> {
  const [row] = await db
    .select()
    .from(tarifPajak)
    .where(eq(tarifPajak.id, id))
    .limit(1);
  return row ?? null;
}

async function adaOverlap(
  klienId: string | null,
  input: TarifInput,
  excludeId?: string,
): Promise<boolean> {
  const scope = klienId
    ? eq(tarifPajak.klienId, klienId)
    : isNull(tarifPajak.klienId);
  const conditions = [
    scope,
    eq(tarifPajak.jenis, input.jenis),
    lte(tarifPajak.berlakuDari, input.berlakuSampai ?? "9999-12-31"),
    or(
      isNull(tarifPajak.berlakuSampai),
      gte(tarifPajak.berlakuSampai, input.berlakuDari),
    ),
  ];
  if (excludeId) {
    conditions.push(ne(tarifPajak.id, excludeId));
  }
  const [row] = await db
    .select({ id: tarifPajak.id })
    .from(tarifPajak)
    .where(and(...conditions))
    .limit(1);
  return Boolean(row);
}

export async function createTarif(
  klienId: string | null,
  input: TarifInput,
  userId: string,
  batchImporId: string | null = null,
): Promise<TarifResult> {
  if (await adaOverlap(klienId, input)) {
    return { ok: false, kind: "overlap" };
  }
  const [row] = await db
    .insert(tarifPajak)
    .values({
      klienId,
      jenis: input.jenis,
      berlakuDari: input.berlakuDari,
      berlakuSampai: input.berlakuSampai,
      tarifPersen: input.tarifPersen,
      parameter: input.parameter,
      batchImporId,
      createdBy: userId,
      updatedBy: userId,
    })
    .returning({ id: tarifPajak.id });
  return { ok: true, id: row.id };
}

export async function updateTarif(
  id: string,
  klienId: string | null,
  input: TarifInput,
  userId: string,
): Promise<TarifResult> {
  if (await adaOverlap(klienId, input, id)) {
    return { ok: false, kind: "overlap" };
  }
  await db
    .update(tarifPajak)
    .set({
      jenis: input.jenis,
      berlakuDari: input.berlakuDari,
      berlakuSampai: input.berlakuSampai,
      tarifPersen: input.tarifPersen,
      parameter: input.parameter,
      updatedBy: userId,
    })
    .where(eq(tarifPajak.id, id));
  return { ok: true, id };
}

export async function deleteTarif(id: string): Promise<void> {
  await db.delete(tarifPajak).where(eq(tarifPajak.id, id));
}

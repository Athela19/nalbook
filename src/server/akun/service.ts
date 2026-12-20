import { and, asc, eq } from "drizzle-orm";
import { db } from "../db/client";
import { akun } from "../db/schema";

type Akun = typeof akun.$inferSelect;
import { isUuid } from "../klien/service";
import type { akunSchema } from "./validation";
import type { z } from "zod";

export type AkunInput = z.infer<typeof akunSchema>;

export async function listAkunByKlien(klienId: string): Promise<Akun[]> {
  if (!isUuid(klienId)) {
    return [];
  }
  return db
    .select()
    .from(akun)
    .where(eq(akun.klienId, klienId))
    .orderBy(asc(akun.kode));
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

export async function createAkun(
  klienId: string,
  input: AkunInput,
  userId: string,
): Promise<string | null> {
  if (!(await isValidInduk(klienId, input.indukId))) {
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
  await db
    .update(akun)
    .set({
      kode: input.kode,
      nama: input.nama,
      tipe: input.tipe,
      saldoNormal: input.saldoNormal ?? null,
      indukId: input.indukId ?? null,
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

import { and, asc, eq } from "drizzle-orm";
import { db } from "../db/client";
import { barisLaporan } from "../db/schema";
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

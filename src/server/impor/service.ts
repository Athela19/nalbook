import { and, eq, inArray, isNull, lt } from "drizzle-orm";
import { db } from "../db/client";
import { akun, batchImpor, klien, tarifPajak } from "../db/schema";
import type { ImportJenis } from "@/src/lib/impor";
import { klienSchema } from "../klien/validation";
import type { z } from "zod";
import { akunSchema } from "../akun/validation";
import { rentangTumpangTindih, tarifSchema } from "../tarif/validation";
import { isUuid } from "../klien/service";

type ChunkResult =
  | { ok: true; count: number }
  | {
      ok: false;
      kind: "invalid" | "duplicate" | "notfound" | "state";
    };

class InvalidRowError extends Error {}

function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error;
  while (current !== null && typeof current === "object") {
    if ("code" in current && (current as { code?: unknown }).code === "23505") {
      return true;
    }
    current =
      "cause" in current ? (current as { cause?: unknown }).cause : null;
  }
  return false;
}

export async function startBatch(
  jenis: ImportJenis,
  klienId: string | null,
  namaFile: string,
  total: number,
  userId: string,
): Promise<string> {
  const batasYatim = new Date(Date.now() - 30 * 60 * 1000);
  const yatim = await db
    .select({ id: batchImpor.id, jenisFile: batchImpor.jenisFile })
    .from(batchImpor)
    .where(
      and(
        eq(batchImpor.status, "diproses"),
        lt(batchImpor.createdAt, batasYatim),
      ),
    );
  for (const batchYatim of yatim) {
    await abortBatch(
      batchYatim.id,
      batchYatim.jenisFile as ImportJenis,
      "orphan",
    );
  }
  const [row] = await db
    .insert(batchImpor)
    .values({
      jenisFile: jenis,
      klienId,
      namaFileAsli: namaFile,
      status: "diproses",
      jumlahBaris: total,
      createdBy: userId,
    })
    .returning({ id: batchImpor.id });
  return row.id;
}

async function getBatch(batchId: string) {
  if (!isUuid(batchId)) {
    return null;
  }
  const [row] = await db
    .select()
    .from(batchImpor)
    .where(eq(batchImpor.id, batchId))
    .limit(1);
  return row ?? null;
}

export async function chunkBatch(
  batchId: string,
  jenis: ImportJenis,
  rows: Record<string, string>[],
  userId: string,
): Promise<ChunkResult> {
  const batch = await getBatch(batchId);
  if (!batch) {
    return { ok: false, kind: "notfound" };
  }
  if (batch.jenisFile !== jenis || batch.status !== "diproses") {
    return { ok: false, kind: "state" };
  }

  try {
    if (jenis === "klien") {
      const parsedRows: z.infer<typeof klienSchema>[] = [];
      for (const row of rows) {
        const parsed = klienSchema.safeParse(row);
        if (!parsed.success) {
          return { ok: false, kind: "invalid" };
        }
        parsedRows.push(parsed.data);
      }
      await db.transaction(async (tx) => {
        for (const parsed of parsedRows) {
          await tx.insert(klien).values({
            nama: parsed.nama,
            npwp: parsed.npwp ?? null,
            jenisWp: parsed.jenisWp,
            bentukUsaha: parsed.bentukUsaha ?? null,
            industri: parsed.industri ?? null,
            alamat: parsed.alamat ?? null,
            aktif: parsed.aktif ?? true,
            batchImporId: batchId,
            createdBy: userId,
            updatedBy: userId,
          });
        }
      });
      return { ok: true, count: rows.length };
    }

    if (jenis === "tarif") {
      const targetKlienId = batch.klienId;
      const parsedRows: z.infer<typeof tarifSchema>[] = [];
      for (const row of rows) {
        const parsed = tarifSchema.safeParse({
          jenis: row.jenis ?? "",
          berlakuDari: row.berlakuDari ?? "",
          berlakuSampai: row.berlakuSampai ? row.berlakuSampai : null,
          tarifPersen: row.tarifPersen ?? "",
          parameter: null,
        });
        if (!parsed.success) {
          return { ok: false, kind: "invalid" };
        }
        parsedRows.push(parsed.data);
      }
      for (let i = 0; i < parsedRows.length; i += 1) {
        for (let j = i + 1; j < parsedRows.length; j += 1) {
          const a = parsedRows[i];
          const b = parsedRows[j];
          if (
            a.jenis === b.jenis &&
            rentangTumpangTindih(
              a.berlakuDari,
              a.berlakuSampai,
              b.berlakuDari,
              b.berlakuSampai,
            )
          ) {
            return { ok: false, kind: "invalid" };
          }
        }
      }
      const jenisUnik = [...new Set(parsedRows.map((row) => row.jenis))];
      if (jenisUnik.length > 0) {
        const scope = targetKlienId
          ? eq(tarifPajak.klienId, targetKlienId)
          : isNull(tarifPajak.klienId);
        const existing = await db
          .select({
            jenis: tarifPajak.jenis,
            berlakuDari: tarifPajak.berlakuDari,
            berlakuSampai: tarifPajak.berlakuSampai,
          })
          .from(tarifPajak)
          .where(and(scope, inArray(tarifPajak.jenis, jenisUnik)));
        for (const parsed of parsedRows) {
          const tabrakan = existing.some(
            (row) =>
              row.jenis === parsed.jenis &&
              rentangTumpangTindih(
                parsed.berlakuDari,
                parsed.berlakuSampai,
                row.berlakuDari,
                row.berlakuSampai,
              ),
          );
          if (tabrakan) {
            return { ok: false, kind: "invalid" };
          }
        }
      }
      await db.transaction(async (tx) => {
        for (const parsed of parsedRows) {
          await tx.insert(tarifPajak).values({
            klienId: targetKlienId,
            jenis: parsed.jenis,
            berlakuDari: parsed.berlakuDari,
            berlakuSampai: parsed.berlakuSampai,
            tarifPersen: parsed.tarifPersen,
            parameter: parsed.parameter,
            batchImporId: batchId,
            createdBy: userId,
            updatedBy: userId,
          });
        }
      });
      return { ok: true, count: rows.length };
    }

    const klienId = batch.klienId;
    if (!klienId) {
      return { ok: false, kind: "invalid" };
    }
    await db.transaction(async (tx) => {
      for (const row of rows) {
        const base = akunSchema.safeParse({
          kode: row.kode ?? "",
          nama: row.nama ?? "",
          tipe: row.tipe ?? "",
          saldoNormal: row.saldoNormal ? row.saldoNormal : null,
          indukId: null,
        });
        if (!base.success) {
          throw new InvalidRowError();
        }
        let indukId: string | undefined;
        const indukKode = (row.indukKode ?? "").trim();
        if (indukKode) {
          if (indukKode === base.data.kode) {
            throw new InvalidRowError();
          }
          const [parent] = await tx
            .select({ id: akun.id, indukId: akun.indukId })
            .from(akun)
            .where(and(eq(akun.klienId, klienId), eq(akun.kode, indukKode)))
            .limit(1);
          if (!parent) {
            throw new InvalidRowError();
          }
          const visited = new Set<string>([parent.id]);
          let currentIndukId = parent.indukId;
          while (currentIndukId) {
            if (visited.has(currentIndukId)) {
              throw new InvalidRowError();
            }
            visited.add(currentIndukId);
            const [ancestor] = await tx
              .select({ indukId: akun.indukId })
              .from(akun)
              .where(
                and(
                  eq(akun.id, currentIndukId),
                  eq(akun.klienId, klienId),
                ),
              )
              .limit(1);
            if (!ancestor) {
              throw new InvalidRowError();
            }
            currentIndukId = ancestor.indukId;
          }
          indukId = parent.id;
        }
        const parsed = akunSchema.safeParse({
          kode: base.data.kode,
          nama: base.data.nama,
          tipe: base.data.tipe,
          saldoNormal: base.data.saldoNormal ?? null,
          indukId: indukId ?? null,
        });
        if (!parsed.success) {
          throw new InvalidRowError();
        }
        await tx.insert(akun).values({
          klienId,
          kode: parsed.data.kode,
          nama: parsed.data.nama,
          tipe: parsed.data.tipe,
          saldoNormal: parsed.data.saldoNormal ?? null,
          indukId: parsed.data.indukId ?? null,
          aktif: true,
          batchImporId: batchId,
          createdBy: userId,
          updatedBy: userId,
        });
      }
    });
    return { ok: true, count: rows.length };
  } catch (error) {
    if (error instanceof InvalidRowError) {
      return { ok: false, kind: "invalid" };
    }
    if (isUniqueViolation(error)) {
      return { ok: false, kind: "duplicate" };
    }
    throw error;
  }
}

export async function abortBatch(
  batchId: string,
  jenis: ImportJenis,
  alasan?: string,
): Promise<{ ok: true; deleted: number } | { ok: false; kind: "notfound" | "state" }> {
  const batch = await getBatch(batchId);
  if (!batch) {
    return { ok: false, kind: "notfound" };
  }
  if (batch.jenisFile !== jenis) {
    return { ok: false, kind: "state" };
  }
  if (batch.status === "gagal") {
    return { ok: true, deleted: 0 };
  }
  if (batch.status === "ter-commit") {
    return { ok: false, kind: "state" };
  }
  let deleted = 0;
  await db.transaction(async (tx) => {
    if (jenis === "klien") {
      const removed = await tx
        .delete(klien)
        .where(eq(klien.batchImporId, batchId))
        .returning({ id: klien.id });
      deleted = removed.length;
    } else if (jenis === "tarif") {
      const removed = await tx
        .delete(tarifPajak)
        .where(eq(tarifPajak.batchImporId, batchId))
        .returning({ id: tarifPajak.id });
      deleted = removed.length;
    } else {
      const removed = await tx
        .delete(akun)
        .where(eq(akun.batchImporId, batchId))
        .returning({ id: akun.id });
      deleted = removed.length;
    }
    await tx
      .update(batchImpor)
      .set({
        status: "gagal",
        jumlahDitolak: batch.jumlahBaris,
        laporan: {
          rollbackFlag: batchId,
          dihapus: deleted,
          ...(alasan ? { alasan } : {}),
        },
      })
      .where(eq(batchImpor.id, batchId));
  });
  return { ok: true, deleted };
}

export async function completeBatch(
  batchId: string,
  jenis: ImportJenis,
): Promise<{ ok: true; count: number } | { ok: false; kind: "notfound" | "state" }> {
  const batch = await getBatch(batchId);
  if (!batch) {
    return { ok: false, kind: "notfound" };
  }
  if (batch.jenisFile !== jenis || batch.status !== "diproses") {
    return { ok: false, kind: "state" };
  }
  let count = 0;
  if (jenis === "klien") {
    const rows = await db
      .select({ id: klien.id })
      .from(klien)
      .where(eq(klien.batchImporId, batchId));
    count = rows.length;
  } else if (jenis === "tarif") {
    const rows = await db
      .select({ id: tarifPajak.id })
      .from(tarifPajak)
      .where(eq(tarifPajak.batchImporId, batchId));
    count = rows.length;
  } else {
    const rows = await db
      .select({ id: akun.id })
      .from(akun)
      .where(eq(akun.batchImporId, batchId));
    count = rows.length;
  }
  await db
    .update(batchImpor)
    .set({ status: "ter-commit", jumlahBaris: count, jumlahDitolak: 0 })
    .where(eq(batchImpor.id, batchId));
  return { ok: true, count };
}

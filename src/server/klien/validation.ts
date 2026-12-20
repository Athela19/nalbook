import { z } from "zod";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => value || undefined);

export const klienSchema = z.object({
  nama: z.string().trim().min(1).max(200),
  npwp: optionalText(32),
  jenisWp: z.enum(["badan", "orang_pribadi"]),
  bentukUsaha: optionalText(80),
  industri: optionalText(80),
  alamat: optionalText(500),
  aktif: z.boolean().optional(),
});

export const periodeSchema = z
  .object({
    nama: z.string().trim().min(1).max(120),
    tanggalMulai: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    tanggalAkhir: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  })
  .refine((data) => data.tanggalAkhir >= data.tanggalMulai);

const nominalSaldo = z.string().regex(/^\d+(\.\d{1,2})?$/);

export const saldoAwalSchema = z
  .object({
    baris: z
      .array(
        z.object({
          akunId: z.string().trim().regex(UUID_RE),
          debet: nominalSaldo,
          kredit: nominalSaldo,
        }),
      )
      .max(10000),
  })
  .superRefine((data, ctx) => {
    const seen = new Set<string>();
    for (const [index, row] of data.baris.entries()) {
      if (seen.has(row.akunId)) {
        ctx.addIssue({ code: "custom", path: ["baris", index, "akunId"] });
      }
      seen.add(row.akunId);
      if (Number(row.debet) > 0 && Number(row.kredit) > 0) {
        ctx.addIssue({ code: "custom", path: ["baris", index] });
      }
    }
  });

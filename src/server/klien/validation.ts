import { z } from "zod";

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

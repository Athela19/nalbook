import { z } from "zod";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const tanggal = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const fields = {
  jenis: z.enum([
    "pph21_tetap",
    "pph21_tidak_tetap",
    "pph21_tenaga_ahli",
    "pph22",
    "pph23",
    "pph25",
    "pph26",
    "pph4_2_final",
    "final_umkm",
    "pph_badan",
    "ptkp",
    "tarif_progresif_op",
  ]),
  berlakuDari: tanggal,
  berlakuSampai: tanggal
    .nullish()
    .transform((value) => value ?? null),
  tarifPersen: z.string().regex(/^\d{1,3}(\.\d{1,4})?$/),
  parameter: z
    .record(z.string(), z.unknown())
    .nullish()
    .transform((value) => value ?? null),
};

export const tarifSchema = z
  .object(fields)
  .refine(
    (data) =>
      data.berlakuSampai === null || data.berlakuSampai >= data.berlakuDari,
  );

export const buatTarifSchema = z
  .object({
    ...fields,
    klienId: z
      .string()
      .trim()
      .regex(UUID_RE)
      .nullish()
      .transform((value) => value ?? null),
  })
  .refine(
    (data) =>
      data.berlakuSampai === null || data.berlakuSampai >= data.berlakuDari,
  );

export function rentangTumpangTindih(
  dariA: string,
  sampaiA: string | null,
  dariB: string,
  sampaiB: string | null,
): boolean {
  const akhirA = sampaiA ?? "9999-12-31";
  const akhirB = sampaiB ?? "9999-12-31";
  return dariA <= akhirB && dariB <= akhirA;
}

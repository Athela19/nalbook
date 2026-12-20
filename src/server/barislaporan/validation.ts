import { z } from "zod";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const barisLaporanSchema = z.object({
  jenis: z.enum(["nrc", "lr", "nrc_pajak", "lr_pajak"]),
  kode: z.string().trim().min(1).max(32),
  nama: z.string().trim().min(1).max(200),
  urutan: z.number().int().min(0),
  perlakuan: z.enum([
    "aset",
    "hutang_modal",
    "pendapatan",
    "hpp",
    "biaya",
    "subtotal",
    "lainnya",
  ]),
  indukId: z
    .string()
    .trim()
    .regex(UUID_RE)
    .nullish()
    .transform((value) => value ?? undefined),
});

import { z } from "zod";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const akunSchema = z
  .object({
    kode: z.string().trim().min(1).max(32),
    nama: z.string().trim().min(1).max(200),
    tipe: z.enum([
      "aset",
      "hutang",
      "modal",
      "pendapatan",
      "hpp",
      "biaya",
      "grup",
      "ikhtisar",
    ]),
    saldoNormal: z
      .enum(["debet", "kredit"])
      .nullish()
      .transform((value) => value ?? undefined),
    indukId: z
      .string()
      .trim()
      .regex(UUID_RE)
      .nullish()
      .transform((value) => value ?? undefined),
    barisNrcId: z
      .string()
      .trim()
      .regex(UUID_RE)
      .nullish()
      .transform((value) => value ?? undefined),
    barisLrId: z
      .string()
      .trim()
      .regex(UUID_RE)
      .nullish()
      .transform((value) => value ?? undefined),
    barisNrcPajakId: z
      .string()
      .trim()
      .regex(UUID_RE)
      .nullish()
      .transform((value) => value ?? undefined),
    barisLrPajakId: z
      .string()
      .trim()
      .regex(UUID_RE)
      .nullish()
      .transform((value) => value ?? undefined),
    aktif: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.tipe !== "grup" && !data.saldoNormal) {
      ctx.addIssue({ code: "custom", path: ["saldoNormal"] });
    }
  });

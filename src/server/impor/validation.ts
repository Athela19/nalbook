import { z } from "zod";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const startImporSchema = z.object({
  klienId: z
    .string()
    .trim()
    .regex(UUID_RE)
    .nullish()
    .transform((value) => value ?? undefined),
  namaFile: z.string().trim().min(1).max(260),
  total: z.number().int().min(0),
});

export const chunkImporSchema = z.object({
  batchId: z.string().trim().regex(UUID_RE),
  rows: z.array(z.record(z.string(), z.string())).min(1).max(2000),
});

export const batchImporSchema = z.object({
  batchId: z.string().trim().regex(UUID_RE),
});

import { z } from "zod";

export const confirmImportSchema = z.object({
  skip_invalid: z.boolean().optional(),
});

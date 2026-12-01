import { z } from "zod";

export const assignClientSchema = z.object({
  user_id: z.string().uuid({ error: "ID konsultan tidak valid." }),
  access_scope: z.any().optional(),
});

export type AssignClientInput = z.infer<typeof assignClientSchema>;
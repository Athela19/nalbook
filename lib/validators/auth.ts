import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: "Format email tidak valid." })),
  password: z.string().min(1, { error: "Kata sandi wajib diisi." }),
});

export type LoginInput = z.infer<typeof loginSchema>;

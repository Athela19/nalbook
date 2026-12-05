import { z } from "zod";

const code = z
  .string()
  .trim()
  .regex(/^\d{6}$/, { error: "Kode autentikator harus 6 digit angka." });

export const mfaCodeSchema = z.object({ code });

export const mfaDisableSchema = z.object({
  password: z.string().min(1, { error: "Kata sandi wajib diisi." }),
  code,
});

export type MfaCodeInput = z.infer<typeof mfaCodeSchema>;
export type MfaDisableInput = z.infer<typeof mfaDisableSchema>;

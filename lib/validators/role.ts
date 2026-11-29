import { z } from "zod";
import { isPermissionCode } from "@/lib/auth/permissions";

const code = z
  .string()
  .trim()
  .min(3, { error: "Kode peran minimal 3 karakter." })
  .max(50, { error: "Kode peran maksimal 50 karakter." })
  .regex(/^[a-z][a-z0-9_]*$/, {
    error: "Kode peran hanya boleh huruf kecil, angka, dan garis bawah.",
  });

const name = z
  .string()
  .trim()
  .min(3, { error: "Nama peran minimal 3 karakter." })
  .max(80, { error: "Nama peran maksimal 80 karakter." });

const permissions = z
  .array(z.string())
  .transform((codes) => [...new Set(codes)])
  .refine((codes) => codes.every(isPermissionCode), {
    error: "Ada izin yang tidak dikenal.",
  });

export const createRoleSchema = z.object({ code, name, permissions });

export const updateRoleSchema = z.object({ name, permissions });

export type CreateRoleInput = z.infer<typeof createRoleSchema>;
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;

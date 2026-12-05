import { z } from "zod";

const name = z
  .string()
  .trim()
  .min(2, { error: "Nama pengguna minimal 2 karakter." })
  .max(100, { error: "Nama pengguna maksimal 100 karakter." });

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Format email tidak valid." }));

const roleId = z.string().uuid({ error: "Peran tidak valid." });

const password = z
  .string()
  .min(8, { error: "Kata sandi minimal 8 karakter." })
  .max(128, { error: "Kata sandi maksimal 128 karakter." });

export const createUserSchema = z.object({ name, email, password, roleId });

export const updateUserSchema = z.object({ name, email, roleId });

export const userStatusSchema = z.enum(["active", "inactive"]);

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UserStatusInput = z.infer<typeof userStatusSchema>;

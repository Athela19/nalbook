import { z } from "zod";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Format email tidak valid." }));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, { error: "Kata sandi wajib diisi." }),
});

export const forgotPasswordSchema = z.object({ email });

export const verifyCodeSchema = z.object({
  email,
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, { error: "Kode verifikasi harus 6 digit angka." }),
});

export const resetPasswordSchema = z.object({
  email,
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, { error: "Kode verifikasi harus 6 digit angka." }),
  password: z
    .string()
    .min(8, { error: "Kata sandi minimal 8 karakter." })
    .max(128, { error: "Kata sandi maksimal 128 karakter." }),
});

export const resetPasswordFormSchema = resetPasswordSchema
  .extend({
    confirmPassword: z
      .string()
      .min(1, { error: "Konfirmasi kata sandi wajib diisi." }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    error: "Konfirmasi kata sandi tidak sama.",
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, { error: "Kata sandi saat ini wajib diisi." }),
    password: z
      .string()
      .min(8, { error: "Kata sandi baru minimal 8 karakter." })
      .max(128, { error: "Kata sandi baru maksimal 128 karakter." }),
    confirmPassword: z
      .string()
      .min(1, { error: "Konfirmasi kata sandi wajib diisi." }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    error: "Konfirmasi kata sandi tidak sama.",
  })
  .refine((data) => data.currentPassword !== data.password, {
    path: ["password"],
    error: "Kata sandi baru harus berbeda dari kata sandi saat ini.",
  });

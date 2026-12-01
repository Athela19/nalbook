import { z } from "zod";
import { isValidNpwp } from "./tax-id";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Format email tidak valid." }));

const phone = z
  .string()
  .trim()
  .regex(/^[\d\s+\-]+$/, { error: "Format nomor telepon tidak valid." })
  .min(8, { error: "Nomor telepon minimal 8 digit." });

const alphanumeric = z.string().trim().regex(/^[a-zA-Z0-9 _-]+$/, {
  error: "Hanya huruf, angka, underscore, spasi, dan tanda hubung yang diizinkan.",
});

const name = z.string().trim().min(2).max(200);

const npwp = z.string().trim().refine(isValidNpwp, {
  error: "NPWP harus 15 digit (format XX.XXX.XXX.X-XXX.XXX) atau 16 digit.",
});

const nik = z
  .string()
  .trim()
  .regex(/^\d{16}$/, { error: "NIK harus 16 digit angka." });

export const createClientSchema = z
  .object({
    client_code: alphanumeric.min(3).max(20),
    client_type: z.enum(["individual", "corporate"]),
    name: name,

    npwp: z
      .string()
      .trim()
      .optional()
      .refine((val) => !val || npwp.safeParse(val).success, {
        message: "NPWP tidak valid.",
      }),

    nik: z
      .string()
      .trim()
      .optional()
      .refine((val) => !val || nik.safeParse(val).success, {
        message: "NIK tidak valid.",
      }),

    address: z.string().trim().min(5).max(500),
    contact_person: z.string().trim().min(1).max(100),
    phone: phone,
    email: email,
  })
  .superRefine((data, ctx) => {
    if (data.client_type === "corporate" && !data.npwp) {
      ctx.addIssue({
        code: "custom",
        path: ["npwp"],
        message: "NPWP wajib diisi untuk klien badan usaha.",
      });
    }
    if (data.client_type === "individual" && !data.nik) {
      ctx.addIssue({
        code: "custom",
        path: ["nik"],
        message: "NIK wajib diisi untuk klien individu.",
      });
    }
  });

export const updateClientSchema = z.object({
  name: name.optional(),
  npwp: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || npwp.safeParse(val).success, {
      message: "NPWP tidak valid.",
    }),
  nik: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || nik.safeParse(val).success, {
      message: "NIK tidak valid.",
    }),
  address: z.string().trim().min(5).max(500).optional(),
  contact_person: z.string().trim().min(1).max(100).optional(),
  phone: phone.optional(),
  email: email.optional(),
}).partial();

export type CreateClientInput = z.infer<typeof createClientSchema>;
export type UpdateClientInput = z.infer<typeof updateClientSchema>;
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

const companyCode = alphanumeric.min(3).max(20);

const name = z.string().trim().min(2).max(200);

const npwp = z.string().trim().refine(isValidNpwp, {
  error: "NPWP harus 15 digit (format XX.XXX.XXX.X-XXX.XXX) atau 16 digit.",
});

const pkpStatus = z.enum(["pkp", "non_pkp"]);

export const createCompanySchema = z.object({
  company_code: companyCode,
  legal_name: name,
  npwp: npwp,
  pkp_status: pkpStatus,
  address: z.string().trim().min(5).max(500),
  contact_person: z.string().trim().min(1).max(100),
  phone: phone,
  email: email,
  tax_office: z.string().trim().min(1).max(200),
  business_type: z.string().trim().min(1).max(100),
});

export const updateCompanySchema = z.object({
  legal_name: name.optional(),
  address: z.string().trim().min(5).max(500).optional(),
  contact_person: z.string().trim().min(1).max(100).optional(),
  phone: phone.optional(),
  email: email.optional(),
  pkp_status: pkpStatus.optional(),
  tax_office: z.string().trim().min(1).max(200).optional(),
  business_type: z.string().trim().min(1).max(100).optional(),
}).partial();

export type CreateCompanyInput = z.infer<typeof createCompanySchema>;
export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>;
export const IMPORT_TYPES = [
  { value: "trial_balance", label: "Neraca Saldo" },
  { value: "profit_loss", label: "Laba Rugi" },
  { value: "withholding_slip", label: "Bukti Potong" },
  { value: "payment_proof", label: "Bukti Pembayaran" },
] as const;

export type ImportType = (typeof IMPORT_TYPES)[number]["value"];

export type ImportStatus = "preview" | "confirmed" | "failed";

export type ImportRowStatus = "valid" | "invalid" | "posted" | "skipped";

export const IMPORT_MAX_FILE_BYTES = 10 * 1024 * 1024;
export const IMPORT_MAX_ROWS = 5000;

export type ImportJobSummary = {
  id: string;
  company_id: string;
  company_name: string;
  client_name: string;
  import_type: ImportType;
  file_name: string;
  status: ImportStatus;
  total_rows: number;
  valid_rows: number;
  invalid_rows: number;
  error_message: string | null;
  uploaded_by_name: string;
  confirmed_at: string | null;
  created_at: string;
};

export type ImportJobDetail = ImportJobSummary & {
  confirmed_by_name: string | null;
};

export type ImportRow = {
  id: string;
  row_number: number;
  raw_data: Record<string, unknown>;
  normalized_data: Record<string, unknown>;
  business_key: string | null;
  status: ImportRowStatus;
  error_message: string | null;
};

export type ImportSummary = {
  total: number;
  preview: number;
  confirmed: number;
};

export type ImportPaginationMeta = {
  page: number;
  page_size: number;
  total: number;
};

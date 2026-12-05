import "server-only";
import ExcelJS from "exceljs";
import {
  IMPORT_MAX_ROWS,
  type ImportRowStatus,
  type ImportType,
} from "./types";

type ParsedImportRow = {
  rowNumber: number;
  rawData: Record<string, string>;
  normalizedData: Record<string, string>;
  businessKey: string | null;
  status: ImportRowStatus;
  errorMessage: string | null;
};

type ParseResult = {
  rows: ParsedImportRow[];
  error: string | null;
};

type MatrixRow = {
  rowNumber: number;
  values: string[];
};

const HEADER_ALIASES: Record<string, string> = {
  kode: "account_code",
  kode_akun: "account_code",
  kodeakun: "account_code",
  kode_perkiraan: "account_code",
  account_code: "account_code",
  accountcode: "account_code",
  acct_code: "account_code",
  nama: "account_name",
  nama_akun: "account_name",
  namaakun: "account_name",
  nama_perkiraan: "account_name",
  account_name: "account_name",
  accountname: "account_name",
  uraian: "account_name",
  keterangan: "account_name",
  debit: "debit",
  debet: "debit",
  debit_rp: "debit",
  debitrp: "debit",
  credit: "credit",
  kredit: "credit",
  credit_rp: "credit",
  kredit_rp: "credit",
  jumlah: "amount",
  nominal: "amount",
  nilai: "amount",
  saldo: "amount",
  amount: "amount",
  nomor_dokumen: "document_number",
  nomer_dokumen: "document_number",
  no_dokumen: "document_number",
  no_bukti: "document_number",
  nomor_bukti: "document_number",
  document_number: "document_number",
  document_no: "document_number",
  doc_no: "document_number",
  jenis_pajak: "tax_type",
  tipe_pajak: "tax_type",
  tax_type: "tax_type",
  referensi: "reference",
  reference: "reference",
  no_referensi: "reference",
  nomor_referensi: "reference",
  ref: "reference",
  tanggal: "date",
  tgl: "date",
  tanggal_bayar: "date",
  tanggal_dokumen: "date",
  payment_date: "date",
  date: "date",
};

const REQUIRED_FIELDS: Record<ImportType, string[]> = {
  trial_balance: ["account_code", "account_name", "debit", "credit"],
  profit_loss: ["account_code", "account_name", "amount"],
  withholding_slip: ["document_number", "tax_type", "amount"],
  payment_proof: ["reference", "amount", "date"],
};

const FIELD_LABELS: Record<string, string> = {
  account_code: "kode akun",
  account_name: "nama akun",
  debit: "debit",
  credit: "kredit",
  amount: "jumlah",
  document_number: "nomor dokumen",
  tax_type: "jenis pajak",
  reference: "referensi",
  date: "tanggal",
};

function fieldLabel(field: string) {
  return FIELD_LABELS[field] ?? field;
}

function normalizeHeader(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function canonicalHeader(value: string) {
  const normalized = normalizeHeader(value);
  return HEADER_ALIASES[normalized] ?? normalized;
}

function cellText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);

  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (Array.isArray(record.richText)) {
      return record.richText
        .map((part) =>
          typeof part === "object" && part !== null
            ? String((part as { text?: unknown }).text ?? "")
            : "",
        )
        .join("")
        .trim();
    }
    if (record.result !== undefined && record.result !== null) {
      return cellText(record.result);
    }
    if (record.text !== undefined && record.text !== null) {
      return String(record.text).trim();
    }
    return "";
  }

  return String(value).trim();
}

function detectDelimiter(text: string) {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const comma = (firstLine.match(/,/g) ?? []).length;
  const semicolon = (firstLine.match(/;/g) ?? []).length;
  return semicolon > comma ? ";" : ",";
}

function parseCsv(text: string): string[][] {
  const delimiter = detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];

    if (quoted) {
      if (character === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        field += character;
      }
      continue;
    }

    if (character === '"') {
      quoted = true;
    } else if (character === delimiter) {
      row.push(field);
      field = "";
    } else if (character === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (character !== "\r") {
      field += character;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

async function readMatrix(buffer: Buffer, fileName: string): Promise<MatrixRow[]> {
  if (fileName.toLowerCase().endsWith(".csv")) {
    const text = new TextDecoder("utf-8").decode(buffer).replace(/^\uFEFF/, "");
    const rows = parseCsv(text);
    return rows
      .map((values, index) => ({
        rowNumber: index + 1,
        values: values.map((value) => value.trim()),
      }))
      .filter((row) => row.values.some(Boolean));
  }

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(
    buffer as unknown as Parameters<typeof workbook.xlsx.load>[0],
  );
  const sheet = workbook.worksheets[0];
  if (!sheet) return [];

  const rows: MatrixRow[] = [];
  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    const values: string[] = [];
    for (let column = 1; column <= sheet.columnCount; column += 1) {
      values.push(cellText(row.getCell(column).value));
    }
    if (values.some(Boolean)) rows.push({ rowNumber, values });
  });

  return rows;
}

function parseAmount(value: string): number | null {
  const original = value.trim();
  if (!original) return null;

  const negative = original.startsWith("(") && original.endsWith(")");
  let text = original.replace(/[^\d,.-]/g, "");
  if (!text) return null;

  if (text.includes(",") && text.includes(".")) {
    if (text.lastIndexOf(",") > text.lastIndexOf(".")) {
      text = text.replace(/\./g, "").replace(",", ".");
    } else {
      text = text.replace(/,/g, "");
    }
  } else if (text.includes(",")) {
    text = text.replace(",", ".");
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(text)) {
    text = text.replace(/\./g, "");
  }

  const parsed = Number(text);
  if (!Number.isFinite(parsed)) return null;
  return negative ? -Math.abs(parsed) : parsed;
}

function isValidDateParts(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function toIsoDate(year: number, month: number, day: number) {
  if (!isValidDateParts(year, month, day)) return null;
  return `${year.toString().padStart(4, "0")}-${month
    .toString()
    .padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
}

function parseDate(value: string): string | null {
  const text = value.trim();
  if (!text) return null;

  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
  if (iso) return toIsoDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));

  const local = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(text);
  if (local) return toIsoDate(Number(local[3]), Number(local[2]), Number(local[1]));

  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10);
}

function businessKeyFor(type: ImportType, normalized: Record<string, string>) {
  switch (type) {
    case "trial_balance":
    case "profit_loss":
      return normalized.account_code || null;
    case "withholding_slip":
      return normalized.document_number || null;
    case "payment_proof":
      return normalized.reference || null;
  }
}

function validateRow(
  type: ImportType,
  normalized: Record<string, string>,
): string[] {
  const errors: string[] = [];

  if (type === "trial_balance") {
    if (!normalized.account_code) errors.push("Kode akun wajib diisi.");
    if (!normalized.account_name) errors.push("Nama akun wajib diisi.");

    const debitRaw = normalized.debit ?? "";
    const creditRaw = normalized.credit ?? "";
    const debit = parseAmount(debitRaw);
    const credit = parseAmount(creditRaw);

    if (debitRaw && debit === null) errors.push("Nilai debit tidak valid.");
    if (creditRaw && credit === null) errors.push("Nilai kredit tidak valid.");
    if (debit !== null && debit < 0) errors.push("Debit tidak boleh negatif.");
    if (credit !== null && credit < 0) errors.push("Kredit tidak boleh negatif.");
    if (!debitRaw && !creditRaw) errors.push("Debit atau kredit wajib diisi.");
    if (debit && credit) errors.push("Isi salah satu debit atau kredit, bukan keduanya.");
  }

  if (type === "profit_loss") {
    if (!normalized.account_code) errors.push("Kode akun wajib diisi.");
    if (!normalized.account_name) errors.push("Nama akun wajib diisi.");
    if (!normalized.amount) errors.push("Jumlah wajib diisi.");
    if (normalized.amount && parseAmount(normalized.amount) === null) {
      errors.push("Nilai jumlah tidak valid.");
    }
  }

  if (type === "withholding_slip") {
    if (!normalized.document_number) errors.push("Nomor dokumen wajib diisi.");
    if (!normalized.tax_type) errors.push("Jenis pajak wajib diisi.");
    if (!normalized.amount) errors.push("Jumlah wajib diisi.");
    if (normalized.amount && parseAmount(normalized.amount) === null) {
      errors.push("Nilai jumlah tidak valid.");
    }
  }

  if (type === "payment_proof") {
    if (!normalized.reference) errors.push("Referensi wajib diisi.");
    if (!normalized.amount) errors.push("Jumlah wajib diisi.");
    if (normalized.amount && parseAmount(normalized.amount) === null) {
      errors.push("Nilai jumlah tidak valid.");
    }
    if (!normalized.date) errors.push("Tanggal wajib diisi.");
    if (normalized.date && parseDate(normalized.date) === null) {
      errors.push("Format tanggal tidak valid. Gunakan YYYY-MM-DD atau DD/MM/YYYY.");
    }
  }

  return errors;
}

function trialBalanceError(rows: ParsedImportRow[]) {
  if (rows.some((row) => row.status === "invalid")) return null;

  let debit = 0;
  let credit = 0;

  for (const row of rows) {
    debit += parseAmount(row.normalizedData.debit ?? "") ?? 0;
    credit += parseAmount(row.normalizedData.credit ?? "") ?? 0;
  }

  if (Math.abs(debit - credit) > 0.01) {
    return `Total debit dan kredit tidak seimbang. Debit ${debit.toFixed(
      2,
    )}, kredit ${credit.toFixed(2)}.`;
  }

  return null;
}

export async function parseImportBuffer(
  buffer: Buffer,
  fileName: string,
  importType: ImportType,
): Promise<ParseResult> {
  const matrix = await readMatrix(buffer, fileName);
  if (matrix.length === 0) {
    return { rows: [], error: "File tidak memiliki baris data." };
  }

  const headerRow = matrix[0];
  const headers = headerRow.values;
  const mappedHeaders = headers.map(canonicalHeader);
  const missing = REQUIRED_FIELDS[importType].filter(
    (field) => !mappedHeaders.includes(field),
  );

  if (missing.length > 0) {
    return {
      rows: [],
      error: `Kolom wajib belum ada: ${missing.map(fieldLabel).join(", ")}.`,
    };
  }

  const dataRows = matrix.slice(1);
  if (dataRows.length === 0) {
    return { rows: [], error: "File tidak memiliki baris data." };
  }

  if (dataRows.length > IMPORT_MAX_ROWS) {
    return {
      rows: [],
      error: `Jumlah baris melebihi batas ${IMPORT_MAX_ROWS.toLocaleString(
        "id-ID",
      )}.`,
    };
  }

  const seenKeys = new Set<string>();
  const rows: ParsedImportRow[] = [];

  for (const row of dataRows) {
    const rawData: Record<string, string> = {};
    const normalizedData: Record<string, string> = {};

    headers.forEach((header, index) => {
      const value = row.values[index] ?? "";
      const rawHeader = header || `kolom_${index + 1}`;
      rawData[rawHeader] = value;
      const canonical = mappedHeaders[index];
      if (canonical) normalizedData[canonical] = value;
    });

    let businessKey = businessKeyFor(importType, normalizedData);
    const errors = validateRow(importType, normalizedData);

    if (businessKey) {
      if (seenKeys.has(businessKey)) {
        errors.push(`Kunci bisnis "${businessKey}" duplikat di dalam file.`);
        businessKey = null;
      } else {
        seenKeys.add(businessKey);
      }
    }

    rows.push({
      rowNumber: row.rowNumber,
      rawData,
      normalizedData,
      businessKey,
      status: errors.length > 0 ? "invalid" : "valid",
      errorMessage: errors.length > 0 ? errors.join(" ") : null,
    });
  }

  return {
    rows,
    error: importType === "trial_balance" ? trialBalanceError(rows) : null,
  };
}

import { MESSAGES, type MessageKey } from "./messages";

type ImportColumnType = "teks" | "angka" | "tanggal" | "kode";

interface ImportColumn {
  key: string;
  label: string;
  wajib: boolean;
  tipe: ImportColumnType;
  pilihan?: string[];
}

export type ImportJenis = "klien" | "akun" | "tarif";

export interface ImportDefinition {
  jenis: ImportJenis;
  judul: string;
  butuhKlien: boolean;
  kolom: ImportColumn[];
}

export function labelHeaderImport(column: ImportColumn): string {
  return column.wajib ? `${column.label} *` : column.label;
}

export function ukuranChunkImpor(totalBaris: number): number {
  if (totalBaris < 100) {
    return 20;
  }
  if (totalBaris <= 1000) {
    return 200;
  }
  return 2000;
}

function pesanBaris(
  key: MessageKey,
  params: Record<string, string>,
): string {
  let text: string = MESSAGES[key];
  for (const [k, v] of Object.entries(params)) {
    text = text.replaceAll(`{{${k}}}`, v);
  }
  return text;
}

export const IMPORT_DEFINITIONS: Record<ImportJenis, ImportDefinition> = {
  klien: {
    jenis: "klien",
    judul: "Import Klien",
    butuhKlien: false,
    kolom: [
      { key: "nama", label: "Nama", wajib: true, tipe: "teks" },
      { key: "npwp", label: "NPWP", wajib: false, tipe: "teks" },
      {
        key: "jenisWp",
        label: "Jenis WP",
        wajib: true,
        tipe: "teks",
        pilihan: ["badan", "orang_pribadi"],
      },
      { key: "bentukUsaha", label: "Bentuk Usaha", wajib: false, tipe: "teks" },
      { key: "industri", label: "Industri", wajib: false, tipe: "teks" },
      { key: "alamat", label: "Alamat", wajib: false, tipe: "teks" },
    ],
  },
  akun: {
    jenis: "akun",
    judul: "Import COA",
    butuhKlien: true,
    kolom: [
      { key: "kode", label: "Kode", wajib: true, tipe: "kode" },
      { key: "nama", label: "Nama", wajib: true, tipe: "teks" },
      {
        key: "tipe",
        label: "Tipe",
        wajib: true,
        tipe: "teks",
        pilihan: [
          "aset",
          "hutang",
          "modal",
          "pendapatan",
          "hpp",
          "biaya",
          "grup",
          "ikhtisar",
        ],
      },
      {
        key: "saldoNormal",
        label: "Saldo Normal",
        wajib: false,
        tipe: "teks",
        pilihan: ["debet", "kredit"],
      },
      { key: "indukKode", label: "Kode Induk", wajib: false, tipe: "kode" },
    ],
  },
  tarif: {
    jenis: "tarif",
    judul: "Import Tarif Pajak",
    butuhKlien: false,
    kolom: [
      {
        key: "jenis",
        label: "Jenis",
        wajib: true,
        tipe: "teks",
        pilihan: [
          "pph21_tetap",
          "pph21_tidak_tetap",
          "pph21_tenaga_ahli",
          "pph22",
          "pph23",
          "pph25",
          "pph26",
          "pph4_2_final",
          "final_umkm",
          "pph_badan",
          "ptkp",
          "tarif_progresif_op",
        ],
      },
      { key: "berlakuDari", label: "Berlaku Dari", wajib: true, tipe: "tanggal" },
      { key: "berlakuSampai", label: "Berlaku Sampai", wajib: false, tipe: "tanggal" },
      { key: "tarifPersen", label: "Tarif Persen", wajib: true, tipe: "angka" },
    ],
  },
};

export function isImportJenis(value: string): value is ImportJenis {
  return value === "klien" || value === "akun" || value === "tarif";
}

export function normalizeKode(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return "";
    }
    if (Number.isInteger(value)) {
      return String(value);
    }
    return value.toFixed(2);
  }
  const text = String(value).trim();
  const match = /^(\d+)\.(\d+)$/.exec(text);
  if (match && match[2].length > 2) {
    return Number(text).toFixed(2);
  }
  return text;
}

export function parseAngkaId(value: unknown): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  let text = String(value).trim().replace(/Rp/gi, "").trim();
  if (!text) {
    return null;
  }
  let negative = false;
  if (text.startsWith("(") && text.endsWith(")")) {
    negative = true;
    text = text.slice(1, -1).trim();
  }
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(text)) {
    text = text.replaceAll(".", "").replace(",", ".");
  } else if (/^-?\d+,\d+$/.test(text)) {
    text = text.replace(",", ".");
  } else if (!/^-?\d+(\.\d+)?$/.test(text)) {
    return null;
  }
  const parsed = Number(text);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  return negative ? -parsed : parsed;
}

export function excelSerialToIso(value: number): string | null {
  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }
  const ms = Date.UTC(1899, 11, 30) + Math.floor(value) * 86400000;
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  const iso = date.toISOString().slice(0, 10);
  return iso.startsWith("1899-12-") || iso.startsWith("1900-01-0") ? null : iso;
}

function normalizeTanggal(value: unknown): string {
  if (value === null || value === undefined || value === "") {
    return "";
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : value.toISOString().slice(0, 10);
  }
  if (typeof value === "number") {
    return excelSerialToIso(value) ?? "";
  }
  const text = String(value).trim();
  if (/^\d+$/.test(text)) {
    return excelSerialToIso(Number(text)) ?? "";
  }
  const slash = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(text);
  if (slash) {
    const day = slash[1].padStart(2, "0");
    const month = slash[2].padStart(2, "0");
    return `${slash[3]}-${month}-${day}`;
  }
  return text;
}

function normalizeSelImpor(value: unknown, column: ImportColumn): string {
  if (value === null || value === undefined) {
    return "";
  }
  switch (column.tipe) {
    case "kode":
      return normalizeKode(value);
    case "tanggal":
      return normalizeTanggal(value);
    case "angka": {
      const parsed = parseAngkaId(value);
      return parsed === null ? String(value).trim() : String(parsed);
    }
    default:
      return String(value).trim();
  }
}

function headerKey(value: unknown): string {
  return String(value ?? "")
    .trim()
    .replace(/\s*\*$/, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export interface HasilPetakan {
  baris: Record<string, string>[];
  nomorBaris: number[];
  errors: string[];
  dilewati: number;
  kolomHilang: string[];
}

export function petakanBaris(
  mentah: unknown[][],
  kolom: ImportColumn[],
): HasilPetakan {
  const errors: string[] = [];
  const baris: Record<string, string>[] = [];
  const nomorBaris: number[] = [];
  let dilewati = 0;
  if (mentah.length === 0) {
    return { baris, nomorBaris, errors, dilewati, kolomHilang: kolom.map((c) => c.label) };
  }
  const headers = mentah[0].map(headerKey);
  const indexByKey = new Map<string, number>();
  const kolomHilang: string[] = [];
  for (const column of kolom) {
    const index = headers.indexOf(headerKey(column.label));
    if (index >= 0) {
      indexByKey.set(column.key, index);
    } else if (column.wajib) {
      kolomHilang.push(column.label);
    }
  }
  if (kolomHilang.length > 0) {
    return { baris, nomorBaris, errors, dilewati, kolomHilang };
  }
  for (let r = 1; r < mentah.length; r += 1) {
    const raw = mentah[r];
    const sumberNomor = r + 1;
    if (raw.every((cell) => cell === null || cell === undefined || String(cell).trim() === "")) {
      dilewati += 1;
      continue;
    }
    const row: Record<string, string> = {};
    for (const column of kolom) {
      const index = indexByKey.get(column.key);
      row[column.key] =
        index === undefined ? "" : normalizeSelImpor(raw[index], column);
    }
    let invalid = false;
    for (const column of kolom) {
      const value = row[column.key];
      if (column.wajib && !value) {
        errors.push(
          pesanBaris("IMPOR_ROW_REQUIRED", {
            baris: String(sumberNomor),
            kolom: column.label,
          }),
        );
        invalid = true;
      } else if (column.pilihan && value && !column.pilihan.includes(value)) {
        errors.push(
          pesanBaris("IMPOR_ROW_INVALID_CHOICE", {
            baris: String(sumberNomor),
            kolom: column.label,
            pilihan: column.pilihan.join(", "),
          }),
        );
        invalid = true;
      } else if (column.tipe === "tanggal" && value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        errors.push(
          pesanBaris("IMPOR_ROW_INVALID_DATE", {
            baris: String(sumberNomor),
            kolom: column.label,
          }),
        );
        invalid = true;
      } else if (column.tipe === "angka" && value && parseAngkaId(value) === null) {
        errors.push(
          pesanBaris("IMPOR_ROW_INVALID_NUMBER", {
            baris: String(sumberNomor),
            kolom: column.label,
          }),
        );
        invalid = true;
      }
    }
    if (!invalid) {
      baris.push(row);
      nomorBaris.push(sumberNomor);
    }
  }
  return { baris, nomorBaris, errors, dilewati, kolomHilang };
}

import { describe, expect, it } from "vitest";
import {
  IMPORT_DEFINITIONS,
  excelSerialToIso,
  labelHeaderImport,
  normalizeKode,
  parseAngkaId,
  petakanBaris,
  ukuranChunkImpor,
} from "../src/lib/impor";

describe("ukuranChunkImpor", () => {
  it("menyesuaikan ukuran chunk dengan total data", () => {
    expect(ukuranChunkImpor(0)).toBe(20);
    expect(ukuranChunkImpor(99)).toBe(20);
    expect(ukuranChunkImpor(100)).toBe(200);
    expect(ukuranChunkImpor(1000)).toBe(200);
    expect(ukuranChunkImpor(1001)).toBe(2000);
    expect(ukuranChunkImpor(50000)).toBe(2000);
  });
});

describe("normalizeKode", () => {
  it("mengubah kode float Excel menjadi teks dua desimal", () => {
    expect(normalizeKode(1170.0899999)).toBe("1170.09");
    expect(normalizeKode(6200.17100003)).toBe("6200.17");
    expect(normalizeKode(1120.01)).toBe("1120.01");
    expect(normalizeKode(1100)).toBe("1100");
    expect(normalizeKode("6200.0209999")).toBe("6200.02");
    expect(normalizeKode(" 1120.01 ")).toBe("1120.01");
  });
});

describe("parseAngkaId", () => {
  it("mengurai angka format Indonesia", () => {
    expect(parseAngkaId("1.495.119.799")).toBe(1495119799);
    expect(parseAngkaId("1.234,56")).toBe(1234.56);
    expect(parseAngkaId("(2.500)")).toBe(-2500);
    expect(parseAngkaId(42)).toBe(42);
    expect(parseAngkaId("abc")).toBeNull();
  });
});

describe("excelSerialToIso", () => {
  it("mengonversi serial Excel dan menolak tanggal nol", () => {
    expect(excelSerialToIso(45660)).toBe("2025-01-03");
    expect(excelSerialToIso(0)).toBeNull();
  });
});

describe("petakanBaris", () => {
  it("memetakan header, menormalkan kode, dan melewati baris kosong", () => {
    const hasil = petakanBaris(
      [
        IMPORT_DEFINITIONS.akun.kolom.map((kolom) => labelHeaderImport(kolom)),
        ["1100", "Kas dan Bank", "grup", "", ""],
        ["1120.0100001", "Kas Kecil", "aset", "debet", "1100"],
        ["", "", "", "", ""],
      ],
      IMPORT_DEFINITIONS.akun.kolom,
    );
    expect(hasil.kolomHilang).toEqual([]);
    expect(hasil.errors).toEqual([]);
    expect(hasil.dilewati).toBe(1);
    expect(hasil.baris[1].kode).toBe("1120.01");
    expect(hasil.baris[1].indukKode).toBe("1100");
  });

  it("melaporkan kolom wajib hilang dan nilai enum salah", () => {
    const hilang = petakanBaris([["Kode"]], IMPORT_DEFINITIONS.akun.kolom);
    expect(hilang.kolomHilang).toContain("Nama");
    const salah = petakanBaris(
      [
        IMPORT_DEFINITIONS.klien.kolom.map((kolom) => kolom.label),
        ["X", "", "lainnya", "", "", ""],
      ],
      IMPORT_DEFINITIONS.klien.kolom,
    );
    expect(salah.errors[0]).toContain("Jenis WP");
    expect(salah.baris).toHaveLength(0);
  });
});

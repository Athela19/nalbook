import { describe, expect, it } from "vitest";
import { akunSchema } from "../src/server/akun/validation";
import { TEMPLATE_AKUN_GARMEN } from "../src/server/akun/template";

const INDUK_ID = "123e4567-e89b-12d3-a456-426614174000";

describe("akunSchema", () => {
  it("menerima akun debet valid dengan induk", () => {
    const parsed = akunSchema.parse({
      kode: "1120.01",
      nama: "Kas Kecil",
      tipe: "aset",
      saldoNormal: "debet",
      indukId: INDUK_ID,
      aktif: true,
    });
    expect(parsed.kode).toBe("1120.01");
    expect(parsed.saldoNormal).toBe("debet");
    expect(parsed.indukId).toBe(INDUK_ID);
  });

  it("mengubah saldo normal dan induk kosong menjadi undefined khusus grup", () => {
    const parsed = akunSchema.parse({
      kode: "1100",
      nama: "Kas dan Bank",
      tipe: "grup",
      saldoNormal: null,
      indukId: null,
    });
    expect(parsed.saldoNormal).toBeUndefined();
    expect(parsed.indukId).toBeUndefined();
  });

  it("menolak akun non-grup tanpa saldo normal", () => {
    expect(
      akunSchema.safeParse({
        kode: "1120.01",
        nama: "Kas Kecil",
        tipe: "aset",
        saldoNormal: null,
      }).success,
    ).toBe(false);
  });

  it("menolak kode kosong, nama kosong, dan tipe tidak dikenal", () => {
    expect(
      akunSchema.safeParse({
        kode: " ",
        nama: "Kas",
        tipe: "aset",
        saldoNormal: "debet",
      }).success,
    ).toBe(false);
    expect(
      akunSchema.safeParse({
        kode: "1120",
        nama: " ",
        tipe: "aset",
        saldoNormal: "debet",
      }).success,
    ).toBe(false);
    expect(
      akunSchema.safeParse({
        kode: "1120",
        nama: "Kas",
        tipe: "lainnya",
        saldoNormal: "debet",
      }).success,
    ).toBe(false);
  });

  it("menolak indukId yang bukan UUID", () => {
    expect(
      akunSchema.safeParse({
        kode: "1120.01",
        nama: "Kas Kecil",
        tipe: "aset",
        saldoNormal: "debet",
        indukId: "bukan-uuid",
      }).success,
    ).toBe(false);
  });
});

describe("TEMPLATE_AKUN_GARMEN", () => {
  it("kode unik dan semua indukKode ada di template", () => {
    const kode = TEMPLATE_AKUN_GARMEN.map((row) => row.kode);
    expect(new Set(kode).size).toBe(kode.length);
    const ada = new Set(kode);
    for (const row of TEMPLATE_AKUN_GARMEN) {
      if (row.indukKode) {
        expect(ada.has(row.indukKode)).toBe(true);
      }
    }
  });

  it("setiap baris lolos akunSchema", () => {
    for (const row of TEMPLATE_AKUN_GARMEN) {
      const parsed = akunSchema.safeParse({
        kode: row.kode,
        nama: row.nama,
        tipe: row.tipe,
        saldoNormal: row.saldoNormal,
        aktif: true,
      });
      expect(parsed.success).toBe(true);
    }
  });

  it("tidak ada data sensitif pada nama akun", () => {
    for (const row of TEMPLATE_AKUN_GARMEN) {
      expect(row.nama).not.toMatch(/\d{6,}/);
      expect(row.nama.toLowerCase()).not.toContain("frans");
      expect(row.nama.toLowerCase()).not.toContain("kalos");
      expect(row.nama.toLowerCase()).not.toContain("no. rek");
    }
    const bank = TEMPLATE_AKUN_GARMEN.filter((row) =>
      row.kode.startsWith("1120."),
    );
    expect(bank.length).toBeGreaterThan(0);
    expect(bank.every((row) => row.nama.startsWith("Bank - Rekening"))).toBe(
      true,
    );
  });

  it("pemetaan rule-based terisi untuk akun operasional", () => {
    const kas = TEMPLATE_AKUN_GARMEN.find((row) => row.kode === "1110");
    expect(kas?.barisNrc).toBe("2");
    const penjualan = TEMPLATE_AKUN_GARMEN.find(
      (row) => row.kode === "4100" && row.barisLr === "1",
    );
    expect(penjualan).toBeDefined();
    const grupTanpaPetik = TEMPLATE_AKUN_GARMEN.filter(
      (row) => row.tipe === "grup",
    );
    expect(grupTanpaPetik.every((row) => row.barisNrc === null)).toBe(true);
  });
});

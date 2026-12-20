import { describe, expect, it } from "vitest";
import { akunSchema } from "../src/server/akun/validation";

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

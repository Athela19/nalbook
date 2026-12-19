import { describe, expect, it } from "vitest";
import { klienSchema, periodeSchema } from "../src/server/klien/validation";

describe("klienSchema", () => {
  it("menerima data valid dan mengubah teks kosong menjadi undefined", () => {
    const parsed = klienSchema.parse({
      nama: "PT Contoh",
      npwp: "",
      jenisWp: "badan",
      bentukUsaha: "PT",
      industri: "",
      alamat: "",
    });
    expect(parsed.npwp).toBeUndefined();
    expect(parsed.industri).toBeUndefined();
    expect(parsed.alamat).toBeUndefined();
    expect(parsed.nama).toBe("PT Contoh");
  });

  it("menolak nama kosong dan jenis tidak dikenal", () => {
    expect(
      klienSchema.safeParse({ nama: " ", jenisWp: "badan" }).success,
    ).toBe(false);
    expect(
      klienSchema.safeParse({ nama: "PT X", jenisWp: "lainnya" }).success,
    ).toBe(false);
  });
});

describe("periodeSchema", () => {
  it("menerima rentang tanggal yang benar", () => {
    const parsed = periodeSchema.parse({
      nama: "2026",
      tanggalMulai: "2026-01-01",
      tanggalAkhir: "2026-12-31",
    });
    expect(parsed.tanggalAkhir).toBe("2026-12-31");
  });

  it("menolak tanggal akhir sebelum tanggal mulai", () => {
    expect(
      periodeSchema.safeParse({
        nama: "2026",
        tanggalMulai: "2026-12-31",
        tanggalAkhir: "2026-01-01",
      }).success,
    ).toBe(false);
  });
});

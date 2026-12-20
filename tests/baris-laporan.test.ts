import { describe, expect, it } from "vitest";
import { TEMPLATE_BARIS_LAPORAN } from "../src/server/barislaporan/template";
import { barisLaporanSchema } from "../src/server/barislaporan/validation";
import { akunSchema } from "../src/server/akun/validation";

describe("TEMPLATE_BARIS_LAPORAN", () => {
  it("kode unik per jenis dan urutan menaik", () => {
    const keys = TEMPLATE_BARIS_LAPORAN.map(
      (row) => `${row.jenis}:${row.kode}`,
    );
    expect(new Set(keys).size).toBe(keys.length);
    for (const jenis of ["nrc", "lr", "nrc_pajak", "lr_pajak"] as const) {
      const rows = TEMPLATE_BARIS_LAPORAN.filter((r) => r.jenis === jenis);
      expect(rows.length).toBeGreaterThan(0);
      expect(rows.map((r) => r.urutan)).toEqual(
        rows.map((_, i) => i + 1),
      );
    }
  });

  it("setiap baris template lolos barisLaporanSchema", () => {
    for (const row of TEMPLATE_BARIS_LAPORAN) {
      expect(barisLaporanSchema.safeParse(row).success).toBe(true);
    }
  });
});

describe("akunSchema pemetaan", () => {
  const base = {
    kode: "1101",
    nama: "Kas",
    tipe: "aset",
    saldoNormal: "debet",
  };

  it("menerima id pemetaan uuid dan menolak non-uuid", () => {
    const id = "11111111-1111-4111-8111-111111111111";
    expect(
      akunSchema.safeParse({ ...base, barisNrcId: id }).success,
    ).toBe(true);
    expect(
      akunSchema.safeParse({ ...base, barisNrcId: "bukan-uuid" }).success,
    ).toBe(false);
    expect(akunSchema.safeParse(base).success).toBe(true);
  });
});

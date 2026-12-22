import { describe, expect, it } from "vitest";
import {
  buatTarifSchema,
  rentangTumpangTindih,
  tarifSchema,
} from "../src/server/tarif/validation";
import { IMPORT_DEFINITIONS, petakanBaris } from "../src/lib/impor";

const base = {
  jenis: "pph23",
  berlakuDari: "2025-01-01",
  berlakuSampai: "2025-12-31",
  tarifPersen: "2.0000",
  parameter: null,
};

describe("tarifSchema", () => {
  it("menerima tarif valid dan menolak rentang terbalik", () => {
    expect(tarifSchema.safeParse(base).success).toBe(true);
    expect(
      tarifSchema.safeParse({ ...base, berlakuSampai: "2024-12-31" }).success,
    ).toBe(false);
    expect(
      tarifSchema.safeParse({ ...base, berlakuSampai: null }).success,
    ).toBe(true);
  });

  it("menolak jenis di luar daftar dan tarifPersen di luar presisi kolom", () => {
    expect(tarifSchema.safeParse({ ...base, jenis: "pph99" }).success).toBe(
      false,
    );
    expect(
      tarifSchema.safeParse({ ...base, tarifPersen: "1000" }).success,
    ).toBe(false);
    expect(
      tarifSchema.safeParse({ ...base, tarifPersen: "2.50000" }).success,
    ).toBe(false);
    expect(
      tarifSchema.safeParse({ ...base, tarifPersen: "-1" }).success,
    ).toBe(false);
  });

  it("parameter harus objek JSON atau null, bukan array/skalar", () => {
    expect(
      tarifSchema.safeParse({ ...base, parameter: { batas: 1 } }).success,
    ).toBe(true);
    expect(
      tarifSchema.safeParse({ ...base, parameter: [1] }).success,
    ).toBe(false);
    expect(
      tarifSchema.safeParse({ ...base, parameter: "teks" }).success,
    ).toBe(false);
  });

  it("buatTarifSchema menerima klienId uuid dan null global", () => {
    const id = "11111111-1111-4111-8111-111111111111";
    expect(buatTarifSchema.safeParse({ ...base, klienId: id }).success).toBe(
      true,
    );
    expect(buatTarifSchema.safeParse({ ...base, klienId: null }).success).toBe(
      true,
    );
    expect(
      buatTarifSchema.safeParse({ ...base, klienId: "global" }).success,
    ).toBe(false);
  });
});

describe("definisi impor tarif", () => {
  it("memetakan baris template menjadi field tarifSchema", () => {
    const hasil = petakanBaris(
      [
        ["Jenis", "Berlaku Dari", "Berlaku Sampai", "Tarif Persen"],
        ["pph23", "2026-01-01", "", 2],
        ["pph99", "2026-01-01", "", 2],
      ],
      IMPORT_DEFINITIONS.tarif.kolom,
    );
    expect(hasil.baris).toHaveLength(1);
    expect(
      tarifSchema.safeParse({
        ...hasil.baris[0],
        berlakuSampai: hasil.baris[0].berlakuSampai || null,
        parameter: null,
      }).success,
    ).toBe(true);
    expect(hasil.errors.length).toBeGreaterThan(0);
  });
});

describe("rentangTumpangTindih", () => {
  it("rentang berurutan tanpa celah tidak tumpang tindih", () => {
    expect(
      rentangTumpangTindih("2025-01-01", "2025-12-31", "2026-01-01", null),
    ).toBe(false);
  });

  it("hari yang sama terhitung tumpang tindih", () => {
    expect(
      rentangTumpangTindih(
        "2025-01-01",
        "2025-12-31",
        "2025-12-31",
        "2026-12-31",
      ),
    ).toBe(true);
  });

  it("rentang terbuka menutupi semua rentang sesudahnya", () => {
    expect(
      rentangTumpangTindih("2025-01-01", null, "2030-01-01", "2030-12-31"),
    ).toBe(true);
    expect(
      rentangTumpangTindih("2025-01-01", null, "2020-01-01", "2020-12-31"),
    ).toBe(false);
  });
});

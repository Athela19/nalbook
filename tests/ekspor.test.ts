import { describe, expect, it } from "vitest";
import { susunCsv, ukuranChunkEkspor } from "../src/lib/ekspor";

describe("ukuranChunkEkspor", () => {
  it("menyesuaikan ukuran chunk dengan total data", () => {
    expect(ukuranChunkEkspor(0)).toBe(20);
    expect(ukuranChunkEkspor(99)).toBe(20);
    expect(ukuranChunkEkspor(100)).toBe(200);
    expect(ukuranChunkEkspor(1000)).toBe(200);
    expect(ukuranChunkEkspor(1001)).toBe(2000);
    expect(ukuranChunkEkspor(50000)).toBe(2000);
  });
});

describe("susunCsv", () => {
  it("menyusun header dan baris dengan kutip ganda yang di-escape", () => {
    expect(
      susunCsv(
        ["Nama", "Alamat"],
        [
          ["PT Maju", "Jl. A, No. 1"],
          ['CV "Berkah"', ""],
        ],
      ),
    ).toBe('Nama,Alamat\n"PT Maju","Jl. A, No. 1"\n"CV ""Berkah""",""');
  });

  it("menghasilkan header saja saat tidak ada baris", () => {
    expect(susunCsv(["Nama"], [])).toBe("Nama");
  });
});

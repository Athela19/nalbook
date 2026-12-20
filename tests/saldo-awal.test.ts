import { describe, expect, it } from "vitest";
import { saldoAwalSchema } from "../src/server/klien/validation";

const akunA = "11111111-1111-4111-8111-111111111111";
const akunB = "22222222-2222-4222-8222-222222222222";

describe("saldoAwalSchema", () => {
  it("menerima baris debet atau kredit saja", () => {
    const parsed = saldoAwalSchema.safeParse({
      baris: [
        { akunId: akunA, debet: "1500000.50", kredit: "0" },
        { akunId: akunB, debet: "0", kredit: "1500000.5" },
      ],
    });
    expect(parsed.success).toBe(true);
  });

  it("menolak baris debet dan kredit sekaligus", () => {
    const parsed = saldoAwalSchema.safeParse({
      baris: [{ akunId: akunA, debet: "10", kredit: "5" }],
    });
    expect(parsed.success).toBe(false);
  });

  it("menolak akun duplikat dan nominal negatif/desimal berlebih", () => {
    expect(
      saldoAwalSchema.safeParse({
        baris: [
          { akunId: akunA, debet: "10", kredit: "0" },
          { akunId: akunA, debet: "0", kredit: "10" },
        ],
      }).success,
    ).toBe(false);
    expect(
      saldoAwalSchema.safeParse({
        baris: [{ akunId: akunA, debet: "-10", kredit: "0" }],
      }).success,
    ).toBe(false);
    expect(
      saldoAwalSchema.safeParse({
        baris: [{ akunId: akunA, debet: "1.234", kredit: "0" }],
      }).success,
    ).toBe(false);
  });
});

import { describe, expect, it } from "vitest";

process.env.AUTH_SECRET ??= "test-secret-for-vitest-minimum-32-characters";

const { hashPassword, verifyDummyPassword, verifyPassword } = await import(
  "../src/server/auth/password"
);
const { generateRefreshToken, hashRefreshToken, signAccessToken, verifyAccessToken } =
  await import("../src/server/auth/tokens");

describe("password hashing", () => {
  it("memverifikasi password yang benar dan menolak yang salah", async () => {
    const passwordHash = await hashPassword("rahasia-uji-123");
    expect(passwordHash).not.toContain("rahasia-uji-123");
    await expect(verifyPassword(passwordHash, "rahasia-uji-123")).resolves.toBe(true);
    await expect(verifyPassword(passwordHash, "salah")).resolves.toBe(false);
  });

  it("dummy verify selalu false untuk password sembarang", async () => {
    await expect(verifyDummyPassword("apa-saja")).resolves.toBe(false);
  });
});

describe("access token", () => {
  it("sign lalu verify menghasilkan sub dan role yang sama", async () => {
    const token = await signAccessToken({
      id: "00000000-0000-0000-0000-000000000001",
      role: "admin",
    });
    const payload = await verifyAccessToken(token);
    expect(payload?.sub).toBe("00000000-0000-0000-0000-000000000001");
    expect(payload?.role).toBe("admin");
  });

  it("token yang diubah ditolak", async () => {
    const token = await signAccessToken({
      id: "00000000-0000-0000-0000-000000000001",
      role: "admin",
    });
    const tampered = `${token.slice(0, -3)}xxx`;
    await expect(verifyAccessToken(tampered)).resolves.toBeNull();
    await expect(verifyAccessToken(undefined)).resolves.toBeNull();
    await expect(verifyAccessToken("bukan-token")).resolves.toBeNull();
  });
});

describe("refresh token", () => {
  it("unik per pembuatan dan hash-nya stabil", () => {
    const first = generateRefreshToken();
    const second = generateRefreshToken();
    expect(first).not.toBe(second);
    expect(hashRefreshToken(first)).toBe(hashRefreshToken(first));
    expect(hashRefreshToken(first)).not.toBe(hashRefreshToken(second));
    expect(hashRefreshToken(first)).not.toContain(first);
  });
});

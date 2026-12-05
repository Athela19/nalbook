import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value) throw new Error("AUTH_SECRET belum diisi.");
  return value;
}

export function generateToken(bytes = 32) {
  return randomBytes(bytes).toString("base64url");
}

export function hashToken(token: string) {
  return createHmac("sha256", secret()).update(token).digest("hex");
}

export function signPayload(payload: string) {
  const encoded = Buffer.from(payload).toString("base64url");
  const signature = createHmac("sha256", secret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${signature}`;
}

export function verifySignedPayload(token: string) {
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;

  const expected = createHmac("sha256", secret())
    .update(encoded)
    .digest("base64url");
  const given = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) {
    return null;
  }

  return Buffer.from(encoded, "base64url").toString("utf8");
}

export function accessTtlMinutes() {
  return Number(process.env.AUTH_ACCESS_TTL_MINUTES ?? 480);
}

export function refreshTtlDays() {
  return Number(process.env.AUTH_REFRESH_TTL_DAYS ?? 7);
}

export function absoluteTtlDays() {
  return Number(process.env.AUTH_ABSOLUTE_TTL_DAYS ?? 30);
}

export function addMinutes(minutes: number) {
  return new Date(Date.now() + minutes * 60_000);
}

export function addDays(days: number) {
  return new Date(Date.now() + days * 86_400_000);
}

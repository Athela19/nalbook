import "server-only";
import { hash as argonHash, verify as argonVerify } from "@node-rs/argon2";

export function hashPassword(password: string) {
  return argonHash(password);
}

export async function verifyPassword(passwordHash: string, password: string) {
  try {
    return await argonVerify(passwordHash, password);
  } catch {
    return false;
  }
}

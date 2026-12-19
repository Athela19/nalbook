import { hash, verify } from "@node-rs/argon2";

const DUMMY_HASH =
  "$argon2id$v=19$m=19456,t=2,p=1$UdpsBjOadRDpcSTUJja7dg$aZeboh71h+v5PD4yN1p7aYClsJDhnTy3bJmo47x1b9M";

export function hashPassword(password: string): Promise<string> {
  return hash(password);
}

export async function verifyPassword(
  passwordHash: string,
  password: string,
): Promise<boolean> {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}

export async function verifyDummyPassword(password: string): Promise<boolean> {
  try {
    return await verify(DUMMY_HASH, password);
  } catch {
    return false;
  }
}

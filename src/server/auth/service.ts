import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { users, type User } from "../db/schema";
import {
  REFRESH_MAX_AGE_SECONDS,
  REFRESH_REUSE_GRACE_MS,
} from "./constants";
import {
  verifyDummyPassword,
  verifyPassword,
} from "./password";
import {
  generateRefreshToken,
  hashRefreshToken,
  signAccessToken,
} from "./tokens";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

export function toSessionUser(user: User): SessionUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };
}

export interface IssuedTokens {
  accessToken: string;
  refreshToken?: string;
}

export type AuthResult =
  | { ok: true; user: SessionUser; tokens: IssuedTokens }
  | { ok: false; reason: "invalid" | "locked" | "expired" };

const MAX_FAILED_LOGINS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

function refreshExpiry(): Date {
  return new Date(Date.now() + REFRESH_MAX_AGE_SECONDS * 1000);
}

export async function revokeUserRefresh(userId: string): Promise<void> {
  await db
    .update(users)
    .set({
      refreshTokenHash: null,
      refreshTokenPrevHash: null,
      refreshTokenPrevRotatedAt: null,
      refreshTokenExpiresAt: null,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId));
}

export async function authenticateUser(
  email: string,
  password: string,
): Promise<AuthResult> {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!user || !user.isActive) {
    await verifyDummyPassword(password);
    return { ok: false, reason: "invalid" };
  }

  const now = new Date();
  if (user.lockedUntil && user.lockedUntil > now) {
    return { ok: false, reason: "locked" };
  }

  const passwordOk = await verifyPassword(user.passwordHash, password);
  if (!passwordOk) {
    const lockExpired = user.lockedUntil !== null && user.lockedUntil <= now;
    const failedCount = (lockExpired ? 0 : user.failedLoginCount) + 1;
    await db
      .update(users)
      .set({
        failedLoginCount: failedCount,
        lockedUntil:
          failedCount >= MAX_FAILED_LOGINS
            ? new Date(now.getTime() + LOCK_DURATION_MS)
            : null,
        updatedAt: now,
      })
      .where(eq(users.id, user.id));
    return { ok: false, reason: "invalid" };
  }

  const refreshToken = generateRefreshToken();
  await db
    .update(users)
    .set({
      failedLoginCount: 0,
      lockedUntil: null,
      lastLoginAt: now,
      refreshTokenHash: hashRefreshToken(refreshToken),
      refreshTokenPrevHash: null,
      refreshTokenPrevRotatedAt: null,
      refreshTokenExpiresAt: refreshExpiry(),
      updatedAt: now,
    })
    .where(eq(users.id, user.id));

  return {
    ok: true,
    user: toSessionUser(user),
    tokens: {
      accessToken: await signAccessToken(user),
      refreshToken,
    },
  };
}

export async function rotateRefreshToken(
  presentedToken: string,
): Promise<AuthResult> {
  const presentedHash = hashRefreshToken(presentedToken);
  const now = new Date();

  const [byCurrentHash] = await db
    .select()
    .from(users)
    .where(eq(users.refreshTokenHash, presentedHash))
    .limit(1);

  if (byCurrentHash) {
    if (
      !byCurrentHash.isActive ||
      !byCurrentHash.refreshTokenExpiresAt ||
      byCurrentHash.refreshTokenExpiresAt <= now
    ) {
      await revokeUserRefresh(byCurrentHash.id);
      return { ok: false, reason: "expired" };
    }

    const refreshToken = generateRefreshToken();
    await db
      .update(users)
      .set({
        refreshTokenHash: hashRefreshToken(refreshToken),
        refreshTokenPrevHash: presentedHash,
        refreshTokenPrevRotatedAt: now,
        refreshTokenExpiresAt: refreshExpiry(),
        updatedAt: now,
      })
      .where(eq(users.id, byCurrentHash.id));

    return {
      ok: true,
      user: toSessionUser(byCurrentHash),
      tokens: {
        accessToken: await signAccessToken(byCurrentHash),
        refreshToken,
      },
    };
  }

  const [byPrevHash] = await db
    .select()
    .from(users)
    .where(eq(users.refreshTokenPrevHash, presentedHash))
    .limit(1);

  if (byPrevHash) {
    const rotatedAt = byPrevHash.refreshTokenPrevRotatedAt?.getTime() ?? 0;
    const withinGrace = now.getTime() - rotatedAt <= REFRESH_REUSE_GRACE_MS;
    if (
      withinGrace &&
      byPrevHash.isActive &&
      byPrevHash.refreshTokenExpiresAt &&
      byPrevHash.refreshTokenExpiresAt > now
    ) {
      return {
        ok: true,
        user: toSessionUser(byPrevHash),
        tokens: {
          accessToken: await signAccessToken(byPrevHash),
          refreshToken: undefined,
        },
      };
    }
    await revokeUserRefresh(byPrevHash.id);
  }

  return { ok: false, reason: "expired" };
}

export async function revokeRefreshByPresentedToken(
  presentedToken: string,
): Promise<void> {
  const presentedHash = hashRefreshToken(presentedToken);
  const [byCurrentHash] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.refreshTokenHash, presentedHash))
    .limit(1);
  if (byCurrentHash) {
    await revokeUserRefresh(byCurrentHash.id);
    return;
  }
  const [byPrevHash] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.refreshTokenPrevHash, presentedHash))
    .limit(1);
  if (byPrevHash) {
    await revokeUserRefresh(byPrevHash.id);
  }
}

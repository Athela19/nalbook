import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { users } from "../db/schema";
import {
  ACCESS_COOKIE,
  LOGIN_PATH,
  REFRESH_COOKIE,
  REFRESH_MAX_AGE_SECONDS,
} from "./constants";
import { verifyAccessToken } from "./tokens";
import type { SessionUser } from "./service";

const cookieBase = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
} as const;

export async function setSessionCookies(
  accessToken: string,
  refreshToken?: string,
): Promise<void> {
  const store = await cookies();
  store.set(ACCESS_COOKIE, accessToken, {
    ...cookieBase,
    path: "/",
    maxAge: REFRESH_MAX_AGE_SECONDS,
  });
  if (refreshToken) {
    store.set(REFRESH_COOKIE, refreshToken, {
      ...cookieBase,
      path: "/api/auth",
      maxAge: REFRESH_MAX_AGE_SECONDS,
    });
  }
}

export async function clearSessionCookies(): Promise<void> {
  const store = await cookies();
  store.set(ACCESS_COOKIE, "", { ...cookieBase, path: "/", maxAge: 0 });
  store.set(REFRESH_COOKIE, "", {
    ...cookieBase,
    path: "/api/auth",
    maxAge: 0,
  });
}

async function getAccessToken(): Promise<string | undefined> {
  return (await cookies()).get(ACCESS_COOKIE)?.value;
}

export async function getRefreshToken(): Promise<string | undefined> {
  return (await cookies()).get(REFRESH_COOKIE)?.value;
}

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const payload = await verifyAccessToken(await getAccessToken());
  if (!payload) {
    return null;
  }

  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
      isActive: users.isActive,
    })
    .from(users)
    .where(eq(users.id, payload.sub))
    .limit(1);

  if (!user || !user.isActive) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  } satisfies SessionUser;
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(LOGIN_PATH);
  }
  return user;
}

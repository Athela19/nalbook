import "server-only";
import { cookies } from "next/headers";
import { ACCESS_COOKIE, MFA_COOKIE, REFRESH_COOKIE } from "@/lib/auth/constants";
import { accessTtlMinutes, refreshTtlDays } from "@/lib/auth/token";

const secure = process.env.NODE_ENV === "production";

export async function setAuthCookies(tokens: {
  accessToken: string;
  refreshToken: string;
}) {
  const store = await cookies();
  store.set(ACCESS_COOKIE, tokens.accessToken, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: accessTtlMinutes() * 60,
  });
  store.set(REFRESH_COOKIE, tokens.refreshToken, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: refreshTtlDays() * 86_400,
  });
}

export async function clearAuthCookies() {
  const store = await cookies();
  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
}

export async function readAuthCookies() {
  const store = await cookies();
  return {
    accessToken: store.get(ACCESS_COOKIE)?.value,
    refreshToken: store.get(REFRESH_COOKIE)?.value,
  };
}

export async function setMfaChallengeCookie(token: string) {
  const store = await cookies();
  store.set(MFA_COOKIE, token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 5 * 60,
  });
}

export async function readMfaChallengeCookie() {
  const store = await cookies();
  return store.get(MFA_COOKIE)?.value;
}

export async function clearMfaChallengeCookie() {
  const store = await cookies();
  store.delete(MFA_COOKIE);
}

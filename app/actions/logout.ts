"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  clearAuthCookies,
  clearMfaChallengeCookie,
  readAuthCookies,
} from "@/lib/auth/cookies";
import { requestMeta } from "@/lib/auth/request";
import { logout } from "@/lib/auth/session";

export async function logoutAction() {
  const { accessToken, refreshToken } = await readAuthCookies();

  try {
    if (accessToken || refreshToken) {
      await logout({ accessToken, refreshToken, ...requestMeta(await headers()) });
    }
  } catch (error) {
    console.error("Logout gagal mencabut sesi:", error);
  }

  await clearAuthCookies();
  await clearMfaChallengeCookie();
  redirect("/masuk?logout=1");
}

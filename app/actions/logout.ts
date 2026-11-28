"use server";

import { redirect } from "next/navigation";
import { clearAuthCookies, readAuthCookies } from "@/lib/auth/cookies";
import { requestMeta } from "@/lib/auth/request";
import { logout } from "@/lib/auth/session";
import { headers } from "next/headers";

export async function logoutAction() {
  const { accessToken, refreshToken } = await readAuthCookies();
  if (accessToken || refreshToken) {
    await logout({ accessToken, refreshToken, ...requestMeta(await headers()) });
  }
  await clearAuthCookies();
  redirect("/masuk");
}

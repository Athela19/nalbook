import "server-only";
import { redirect } from "next/navigation";
import { readAuthCookies } from "@/lib/auth/cookies";
import { getSessionUser } from "@/lib/auth/session";

export async function getCurrentUser() {
  const { accessToken, refreshToken } = await readAuthCookies();

  if (accessToken) {
    const user = await getSessionUser(accessToken);
    if (user) return user;
  }

  if (refreshToken) {
    redirect("/api/v1/auth/refresh");
  }

  return null;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/masuk");
  return user;
}

export async function requireInternalUserForPasswordChange() {
  const user = await requireUser();
  if (user.userType !== "internal") redirect("/portal");
  return user;
}

export async function requireInternalUser() {
  const user = await requireInternalUserForPasswordChange();
  if (user.mustChangePassword) redirect("/profile/kata-sandi");
  return user;
}

export async function requireClientUser() {
  const user = await requireUser();
  if (user.userType !== "client") redirect("/dasbor");
  return user;
}

export async function requirePermission(permission: string) {
  const user = await requireInternalUser();
  if (!user.permissions.includes(permission)) redirect("/dasbor");
  return user;
}

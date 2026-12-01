import "server-only";
import { readAuthCookies } from "@/lib/auth/cookies";
import { AuthError } from "@/lib/auth/errors";
import { getSessionUser } from "@/lib/auth/session";

export async function requireApiUser() {
  const { accessToken } = await readAuthCookies();

  if (!accessToken) {
    throw new AuthError("UNAUTHENTICATED", "Silakan masuk terlebih dahulu.", 401);
  }

  const user = await getSessionUser(accessToken);
  if (!user) {
    throw new AuthError(
      "UNAUTHENTICATED",
      "Sesi sudah berakhir. Silakan masuk kembali.",
      401,
    );
  }

  if (user.userType !== "internal") {
    throw new AuthError("FORBIDDEN", "Akses khusus staf internal.", 403);
  }

  return user;
}

export async function requireApiPermission(permission: string) {
  const user = await requireApiUser();

  if (!user.permissions.includes(permission)) {
    throw new AuthError(
      "FORBIDDEN",
      "Anda tidak memiliki izin untuk melakukan aksi ini.",
      403,
    );
  }

  return user;
}

import { getSessionUser } from "@/lib/auth/session";
import { readAuthCookies } from "@/lib/auth/cookies";
import { apiError, apiOk } from "@/lib/api/response";

export async function GET() {
  const { accessToken } = await readAuthCookies();
  if (!accessToken) {
    return apiError("UNAUTHENTICATED", "Silakan masuk terlebih dahulu.", 401);
  }

  const user = await getSessionUser(accessToken);
  if (!user) {
    return apiError("UNAUTHENTICATED", "Sesi sudah berakhir. Silakan masuk kembali.", 401);
  }

  return apiOk({ user });
}

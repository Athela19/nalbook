import {
  clearSessionCookies,
  getRefreshToken,
  setSessionCookies,
} from "@/src/server/auth/session";
import { rotateRefreshToken } from "@/src/server/auth/service";
import { apiError, apiOk } from "@/src/server/api/response";

export async function POST() {
  const presented = await getRefreshToken();
  if (!presented) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }

  const result = await rotateRefreshToken(presented);
  if (!result.ok) {
    await clearSessionCookies();
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }

  await setSessionCookies(
    result.tokens.accessToken,
    result.tokens.refreshToken,
  );

  return apiOk({ user: result.user });
}

import {
  revokeRefreshByPresentedToken,
  revokeUserRefresh,
} from "@/src/server/auth/service";
import {
  clearSessionCookies,
  getCurrentUser,
  getRefreshToken,
} from "@/src/server/auth/session";
import { apiOk } from "@/src/server/api/response";

export async function POST() {
  const user = await getCurrentUser();
  if (user) {
    await revokeUserRefresh(user.id);
  } else {
    const presented = await getRefreshToken();
    if (presented) {
      await revokeRefreshByPresentedToken(presented);
    }
  }

  await clearSessionCookies();
  return apiOk({ loggedOut: true });
}

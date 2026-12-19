import { loginSchema } from "@/src/server/auth/validation";
import { authenticateUser } from "@/src/server/auth/service";
import { setSessionCookies } from "@/src/server/auth/session";
import { apiError, apiOk } from "@/src/server/api/response";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("VALIDATION_INVALID_DATA", 400);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_INVALID_DATA", 400);
  }

  const result = await authenticateUser(
    parsed.data.email,
    parsed.data.password,
  );

  if (!result.ok) {
    return apiError("AUTH_INVALID_CREDENTIALS", 401);
  }

  await setSessionCookies(
    result.tokens.accessToken,
    result.tokens.refreshToken,
  );

  return apiOk({ user: result.user });
}

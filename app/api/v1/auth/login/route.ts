import { AuthError } from "@/lib/auth/errors";
import { login } from "@/lib/auth/session";
import { setAuthCookies } from "@/lib/auth/cookies";
import { requestMeta } from "@/lib/auth/request";
import { loginSchema } from "@/lib/validators/auth";
import { apiError, apiOk } from "@/lib/api/response";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Data yang dikirim tidak valid.",
        400,
        parsed.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      );
    }

    const result = await login({
      ...parsed.data,
      ...requestMeta(request.headers),
    });

    if ("mfaRequired" in result && result.mfaRequired) {
      return apiOk({ mfaRequired: true });
    }

    await setAuthCookies(result.tokens);
    return apiOk({ user: result.user });
  } catch (error) {
    if (error instanceof AuthError) {
      return apiError(error.code, error.message, error.status);
    }
    console.error("Login gagal:", error);
    return apiError("INTERNAL_ERROR", "Terjadi kesalahan pada server.", 500);
  }
}

import { AuthError } from "@/lib/auth/errors";
import {
  clearMfaChallengeCookie,
  readMfaChallengeCookie,
  setAuthCookies,
} from "@/lib/auth/cookies";
import { requestMeta } from "@/lib/auth/request";
import { verifyMfaLogin } from "@/lib/auth/session";
import { mfaCodeSchema } from "@/lib/validators/mfa";
import { apiError, apiOk } from "@/lib/api/response";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = mfaCodeSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Kode autentikator tidak valid.",
        400,
        parsed.error.issues.map((issue) => ({
          field: issue.path.join(".") || "code",
          message: issue.message,
        })),
      );
    }

    const challengeToken = await readMfaChallengeCookie();
    if (!challengeToken) {
      return apiError(
        "UNAUTHENTICATED",
        "Sesi verifikasi tidak ditemukan. Silakan masuk kembali.",
        401,
      );
    }

    const result = await verifyMfaLogin({
      challengeToken,
      code: parsed.data.code,
      ...requestMeta(request.headers),
    });

    await setAuthCookies(result.tokens);
    await clearMfaChallengeCookie();

    return apiOk({ user: result.user });
  } catch (error) {
    if (error instanceof AuthError) {
      return apiError(error.code, error.message, error.status);
    }
    console.error("Verifikasi MFA gagal:", error);
    return apiError("INTERNAL_ERROR", "Terjadi kesalahan pada server.", 500);
  }
}

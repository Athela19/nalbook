import { NextResponse } from "next/server";
import { AuthError } from "@/lib/auth/errors";
import { refreshSession } from "@/lib/auth/session";
import {
  clearAuthCookies,
  clearMfaChallengeCookie,
  readAuthCookies,
  setAuthCookies,
  setMfaChallengeCookie,
} from "@/lib/auth/cookies";
import { requestMeta } from "@/lib/auth/request";
import { apiError, apiOk } from "@/lib/api/response";

async function rotate(request: Request) {
  try {
    const { refreshToken } = await readAuthCookies();
    if (!refreshToken) {
      return apiError("UNAUTHENTICATED", "Sesi tidak ditemukan. Silakan masuk kembali.", 401);
    }

    const result = await refreshSession({
      refreshToken,
      ...requestMeta(request.headers),
    });

    if ("mfaRequired" in result && result.mfaRequired) {
      await clearAuthCookies();
      await setMfaChallengeCookie(result.challengeToken);
      return apiOk({ mfaRequired: true });
    }

    await setAuthCookies(result.tokens);
    return apiOk({ user: result.user });
  } catch (error) {
    if (error instanceof AuthError) {
      await clearAuthCookies();
      await clearMfaChallengeCookie();
      return apiError(error.code, error.message, error.status);
    }
    console.error("Refresh sesi gagal:", error);
    return apiError("INTERNAL_ERROR", "Terjadi kesalahan pada server.", 500);
  }
}

export async function POST(request: Request) {
  return rotate(request);
}

export async function GET(request: Request) {
  const response = await rotate(request);
  const target = response.status === 200 ? "/dasbor" : "/masuk?expired=1";
  return NextResponse.redirect(new URL(target, request.url));
}
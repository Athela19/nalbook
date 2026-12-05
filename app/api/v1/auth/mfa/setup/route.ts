import { AuthError } from "@/lib/auth/errors";
import { requireApiUser } from "@/lib/auth/api";
import { getMfaState, startMfaSetup } from "@/lib/auth/mfa";
import { apiError, apiOk } from "@/lib/api/response";

export async function GET() {
  let user;
  try {
    user = await requireApiUser();
  } catch (error) {
    if (error instanceof AuthError) {
      return apiError(error.code, error.message, error.status);
    }
    // Biarkan bail-out prerender (akses cookies) diteruskan tanpa dicatat.
    throw error;
  }

  try {
    const state = await getMfaState(user.id, user.permissions);

    if (state.enabled) {
      return apiOk({
        enabled: true,
        required: state.required,
        message: "MFA sudah aktif pada akun Anda.",
      });
    }

    const setup =
      state.secret && state.otpauthUri
        ? { secret: state.secret, uri: state.otpauthUri }
        : await startMfaSetup(user.id);

    return apiOk({
      enabled: false,
      required: state.required,
      secret: setup.secret,
      otpauthUri: setup.uri,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return apiError(error.code, error.message, error.status);
    }
    console.error("Setup MFA gagal:", error);
    return apiError("INTERNAL_ERROR", "Terjadi kesalahan pada server.", 500);
  }
}

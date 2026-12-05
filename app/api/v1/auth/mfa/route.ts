import { AuthError } from "@/lib/auth/errors";
import { requireApiUser } from "@/lib/auth/api";
import { disableMfa } from "@/lib/auth/mfa";
import { mfaDisableSchema } from "@/lib/validators/mfa";
import { apiError, apiOk } from "@/lib/api/response";

export async function DELETE(request: Request) {
  try {
    const user = await requireApiUser();
    const body = await request.json();
    const parsed = mfaDisableSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Data tidak valid.",
        400,
      );
    }

    if (user.mfaRequired) {
      return apiError(
        "MFA_REQUIRED",
        "MFA wajib untuk peran Anda sehingga tidak dapat dinonaktifkan.",
        403,
      );
    }

    await disableMfa(user.id, parsed.data);
    return apiOk({ message: "MFA berhasil dinonaktifkan." });
  } catch (error) {
    if (error instanceof AuthError) {
      return apiError(error.code, error.message, error.status);
    }
    console.error("Menonaktifkan MFA gagal:", error);
    return apiError("INTERNAL_ERROR", "Terjadi kesalahan pada server.", 500);
  }
}

import { AuthError } from "@/lib/auth/errors";
import { requireApiUser } from "@/lib/auth/api";
import { enableMfa } from "@/lib/auth/mfa";
import { mfaCodeSchema } from "@/lib/validators/mfa";
import { apiError, apiOk } from "@/lib/api/response";

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const body = await request.json();
    const parsed = mfaCodeSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Kode autentikator tidak valid.",
        400,
      );
    }

    await enableMfa(user.id, parsed.data.code);
    return apiOk({ message: "MFA berhasil diaktifkan." });
  } catch (error) {
    if (error instanceof AuthError) {
      return apiError(error.code, error.message, error.status);
    }
    console.error("Aktivasi MFA gagal:", error);
    return apiError("INTERNAL_ERROR", "Terjadi kesalahan pada server.", 500);
  }
}

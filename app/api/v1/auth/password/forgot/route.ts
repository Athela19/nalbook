import { AuthError } from "@/lib/auth/errors";
import { requestPasswordReset } from "@/lib/auth/password-reset";
import { requestMeta } from "@/lib/auth/request";
import { apiError, apiOk } from "@/lib/api/response";
import { forgotPasswordSchema } from "@/lib/validators/auth";

export async function POST(request: Request) {
  try {
    const parsed = forgotPasswordSchema.safeParse(await request.json());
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

    const meta = requestMeta(request.headers);
    await requestPasswordReset({
      email: parsed.data.email,
      ip: meta.ip,
      requestId: meta.requestId,
    });

    return apiOk({
      message: "Jika email terdaftar, kode verifikasi telah dikirim.",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return apiError(error.code, error.message, error.status);
    }
    console.error("Permintaan reset kata sandi gagal:", error);
    return apiError("INTERNAL_ERROR", "Terjadi kesalahan pada server.", 500);
  }
}

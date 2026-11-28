import { AuthError } from "@/lib/auth/errors";
import { resetPassword } from "@/lib/auth/password-reset";
import { requestMeta } from "@/lib/auth/request";
import { apiError, apiOk } from "@/lib/api/response";
import { resetPasswordSchema } from "@/lib/validators/auth";

export async function POST(request: Request) {
  try {
    const parsed = resetPasswordSchema.safeParse(await request.json());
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
    await resetPassword({
      email: parsed.data.email,
      code: parsed.data.code,
      password: parsed.data.password,
      ip: meta.ip,
      requestId: meta.requestId,
    });

    return apiOk({
      message: "Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru.",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return apiError(error.code, error.message, error.status);
    }
    console.error("Reset kata sandi gagal:", error);
    return apiError("INTERNAL_ERROR", "Terjadi kesalahan pada server.", 500);
  }
}

import { AuthError } from "@/lib/auth/errors";
import { requireApiUser } from "@/lib/auth/api";
import { changePassword } from "@/lib/auth/password-change";
import { requestMeta } from "@/lib/auth/request";
import { changePasswordSchema } from "@/lib/validators/auth";
import { apiError, apiOk } from "@/lib/api/response";

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const body = await request.json();
    const parsed = changePasswordSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Data kata sandi tidak valid.",
        400,
        parsed.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      );
    }

    await changePassword({
      userId: user.id,
      currentPassword: parsed.data.currentPassword,
      password: parsed.data.password,
      ...requestMeta(request.headers),
    });

    return apiOk({ message: "Kata sandi berhasil diperbarui." });
  } catch (error) {
    if (error instanceof AuthError) {
      return apiError(error.code, error.message, error.status);
    }
    console.error("Gagal mengubah kata sandi:", error);
    return apiError("INTERNAL_ERROR", "Terjadi kesalahan pada server.", 500);
  }
}

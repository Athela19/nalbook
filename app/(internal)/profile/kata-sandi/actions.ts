"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requireInternalUserForPasswordChange } from "@/lib/auth/current";
import { AuthError } from "@/lib/auth/errors";
import { changePassword } from "@/lib/auth/password-change";
import { requestMeta } from "@/lib/auth/request";
import { changePasswordSchema } from "@/lib/validators/auth";

export type ChangePasswordState = { error?: string };

export async function changePasswordAction(
  _state: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Data kata sandi tidak valid.",
    };
  }

  const user = await requireInternalUserForPasswordChange();

  try {
    await changePassword({
      userId: user.id,
      currentPassword: parsed.data.currentPassword,
      password: parsed.data.password,
      ...requestMeta(await headers()),
    });
  } catch (error) {
    if (error instanceof AuthError) return { error: error.message };
    console.error("Gagal mengubah kata sandi:", error);
    return { error: "Terjadi kesalahan pada server. Coba lagi." };
  }

  redirect("/profile?saved=password-changed");
}

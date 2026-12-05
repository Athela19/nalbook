"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthError } from "@/lib/auth/errors";
import { setAuthCookies } from "@/lib/auth/cookies";
import { login } from "@/lib/auth/session";
import { requestMeta } from "@/lib/auth/request";
import { loginSchema } from "@/lib/validators/auth";

export type LoginState = { error?: string };

function safeNext(value: FormDataEntryValue | null) {
  return typeof value === "string" && /^\/(dasbor|portal)(\/|$)/.test(value)
    ? value
    : null;
}

export async function loginAction(
  _state: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data yang dikirim tidak valid." };
  }

  let destination = "/dasbor";
  try {
    const result = await login({
      ...parsed.data,
      ...requestMeta(await headers()),
    });
    if (result.mfaRequired) {
      return {
        error:
          "Akun Anda memerlukan verifikasi dua faktor. Hubungi administrator untuk menyelesaikan pengaturan MFA.",
      };
    }
    await setAuthCookies(result.tokens);
    destination =
      safeNext(formData.get("next")) ??
      (result.user.userType === "client" ? "/portal" : "/dasbor");
  } catch (error) {
    if (error instanceof AuthError) return { error: error.message };
    console.error("Login gagal:", error);
    return { error: "Terjadi kesalahan pada server. Coba lagi." };
  }

  redirect(destination);
}

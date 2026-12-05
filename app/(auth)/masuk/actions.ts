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

  const idempotencyKey = formData.get("idempotencyKey");
  const next = safeNext(formData.get("next"));
  let destination = "/dasbor";
  let mfaRequired = false;

  try {
    const result = await login({
      ...parsed.data,
      idempotencyKey:
        typeof idempotencyKey === "string" ? idempotencyKey : null,
      ...requestMeta(await headers()),
    });

    if (result.mfaRequired) {
      mfaRequired = true;
    } else {
      await setAuthCookies(result.tokens);
      destination = result.user.mustChangePassword
        ? "/profile/kata-sandi"
        : next ?? (result.user.userType === "client" ? "/portal" : "/dasbor");
    }
  } catch (error) {
    if (error instanceof AuthError) return { error: error.message };
    console.error("Login gagal:", error);
    return { error: "Terjadi kesalahan pada server. Coba lagi." };
  }

  if (mfaRequired) {
    redirect(
      next
        ? `/masuk/verifikasi?next=${encodeURIComponent(next)}`
        : "/masuk/verifikasi",
    );
  }

  redirect(destination);
}

"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { clearAuthCookies } from "@/lib/auth/cookies";
import { AuthError } from "@/lib/auth/errors";
import { requestPasswordReset, resetPassword } from "@/lib/auth/password-reset";
import { requestMeta } from "@/lib/auth/request";
import {
  forgotPasswordSchema,
  resetPasswordFormSchema,
} from "@/lib/validators/auth";

export type ResetState = {
  step: "email" | "verify";
  email?: string;
  error?: string;
  notice?: string;
};

export async function requestResetAction(
  prevState: ResetState,
  formData: FormData,
): Promise<ResetState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return {
      step: prevState.step,
      email: prevState.email,
      error: parsed.error.issues[0]?.message ?? "Email tidak valid.",
    };
  }

  const meta = requestMeta(await headers());

  try {
    await requestPasswordReset({
      email: parsed.data.email,
      ip: meta.ip,
      requestId: meta.requestId,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        step: prevState.step,
        email: prevState.email,
        error: error.message,
      };
    }
    console.error("Permintaan reset kata sandi gagal:", error);
    return {
      step: prevState.step,
      email: prevState.email,
      error: "Terjadi kesalahan pada server. Coba lagi.",
    };
  }

  return {
    step: "verify",
    email: parsed.data.email,
    notice:
      prevState.step === "verify"
        ? "Kode verifikasi baru telah dikirim jika email terdaftar."
        : "Jika email terdaftar, kode verifikasi telah dikirim.",
  };
}

export async function resetPasswordAction(
  prevState: ResetState,
  formData: FormData,
): Promise<ResetState> {
  const parsed = resetPasswordFormSchema.safeParse({
    email: formData.get("email"),
    code: formData.get("code"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      step: "verify",
      email: prevState.email,
      error:
        parsed.error.issues[0]?.message ?? "Data yang dikirim tidak valid.",
    };
  }

  const meta = requestMeta(await headers());

  try {
    await resetPassword({
      email: parsed.data.email,
      code: parsed.data.code,
      password: parsed.data.password,
      ip: meta.ip,
      requestId: meta.requestId,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        step: "verify",
        email: parsed.data.email,
        error: error.message,
      };
    }
    console.error("Reset kata sandi gagal:", error);
    return {
      step: "verify",
      email: parsed.data.email,
      error: "Terjadi kesalahan pada server. Coba lagi.",
    };
  }

  await clearAuthCookies();
  redirect("/masuk?reset=1");
}

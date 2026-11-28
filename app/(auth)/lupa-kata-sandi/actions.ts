"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { clearAuthCookies } from "@/lib/auth/cookies";
import { AuthError } from "@/lib/auth/errors";
import {
  requestPasswordReset,
  verifyResetOtp,
  resetPassword,
} from "@/lib/auth/password-reset";
import { requestMeta } from "@/lib/auth/request";
import {
  forgotPasswordSchema,
  verifyCodeSchema,
  resetPasswordFormSchema,
} from "@/lib/validators/auth";

export type ResetState = {
  step: "email" | "verify_code" | "new_password";
  email?: string;
  code?: string;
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
      code: prevState.code,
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
        code: prevState.code,
        error: error.message,
      };
    }
    console.error("Permintaan reset kata sandi gagal:", error);
    return {
      step: prevState.step,
      email: prevState.email,
      code: prevState.code,
      error: "Terjadi kesalahan pada server. Coba lagi.",
    };
  }

  return {
    step: "verify_code",
    email: parsed.data.email,
    notice: "Jika email terdaftar, kode verifikasi telah dikirim.",
  };
}

export async function verifyCodeAction(
  prevState: ResetState,
  formData: FormData,
): Promise<ResetState> {
  const email = (formData.get("email") as string) || prevState.email;
  const parsed = verifyCodeSchema.safeParse({
    email,
    code: formData.get("code"),
  });

  if (!parsed.success) {
    return {
      step: "verify_code",
      email,
      error: parsed.error.issues[0]?.message ?? "Kode verifikasi tidak valid.",
    };
  }

  const meta = requestMeta(await headers());

  try {
    await verifyResetOtp({
      email: parsed.data.email,
      code: parsed.data.code,
      ip: meta.ip,
      requestId: meta.requestId,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        step: "verify_code",
        email: parsed.data.email,
        error: error.message,
      };
    }
    console.error("Verifikasi kode gagal:", error);
    return {
      step: "verify_code",
      email: parsed.data.email,
      error: "Terjadi kesalahan pada server. Coba lagi.",
    };
  }

  return {
    step: "new_password",
    email: parsed.data.email,
    code: parsed.data.code,
    notice: "Kode verifikasi berhasil diverifikasi. Masukkan kata sandi baru.",
  };
}

export async function resetPasswordAction(
  prevState: ResetState,
  formData: FormData,
): Promise<ResetState> {
  const email = (formData.get("email") as string) || prevState.email;
  const code = (formData.get("code") as string) || prevState.code;

  const parsed = resetPasswordFormSchema.safeParse({
    email,
    code,
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      step: "new_password",
      email,
      code,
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
        step: "new_password",
        email: parsed.data.email,
        code: parsed.data.code,
        error: error.message,
      };
    }
    console.error("Reset kata sandi gagal:", error);
    return {
      step: "new_password",
      email: parsed.data.email,
      code: parsed.data.code,
      error: "Terjadi kesalahan pada server. Coba lagi.",
    };
  }

  await clearAuthCookies();
  redirect("/masuk?reset=1");
}

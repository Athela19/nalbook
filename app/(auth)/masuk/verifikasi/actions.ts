"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthError } from "@/lib/auth/errors";
import {
  clearMfaChallengeCookie,
  readMfaChallengeCookie,
  setAuthCookies,
} from "@/lib/auth/cookies";
import { getMfaChallengeState, startMfaSetup } from "@/lib/auth/mfa";
import { requestMeta } from "@/lib/auth/request";
import { verifyMfaLogin } from "@/lib/auth/session";
import { mfaCodeSchema } from "@/lib/validators/mfa";

export type MfaVerifyState = { error?: string };

function safeNext(value: FormDataEntryValue | null) {
  return typeof value === "string" && /^\/(dasbor|portal)(\/|$)/.test(value)
    ? value
    : null;
}

export async function startMfaSetupAction() {
  const token = await readMfaChallengeCookie();
  const state = await getMfaChallengeState(token);

  if (!state) redirect("/masuk?expired=1");

  try {
    await startMfaSetup(state.userId);
  } catch (error) {
    if (!(error instanceof AuthError)) throw error;
  }

  redirect("/masuk/verifikasi");
}

export async function verifyMfaAction(
  _state: MfaVerifyState,
  formData: FormData,
): Promise<MfaVerifyState> {
  const parsed = mfaCodeSchema.safeParse({ code: formData.get("code") });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Kode autentikator tidak valid.",
    };
  }

  const challengeToken = await readMfaChallengeCookie();
  if (!challengeToken) {
    return {
      error: "Sesi verifikasi tidak ditemukan. Silakan masuk kembali.",
    };
  }

  let destination = "/dasbor";
  try {
    const result = await verifyMfaLogin({
      challengeToken,
      code: parsed.data.code,
      ...requestMeta(await headers()),
    });

    await setAuthCookies(result.tokens);
    await clearMfaChallengeCookie();

    destination = result.user.mustChangePassword
      ? "/profile/kata-sandi"
      : safeNext(formData.get("next")) ??
        (result.user.userType === "client" ? "/portal" : "/dasbor");
  } catch (error) {
    if (error instanceof AuthError) return { error: error.message };
    console.error("Verifikasi MFA gagal:", error);
    return { error: "Terjadi kesalahan pada server. Coba lagi." };
  }

  redirect(destination);
}

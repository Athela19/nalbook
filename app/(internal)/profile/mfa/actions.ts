"use server";

import { redirect } from "next/navigation";
import { requireInternalUser } from "@/lib/auth/current";
import { AuthError } from "@/lib/auth/errors";
import { disableMfa, enableMfa, startMfaSetup } from "@/lib/auth/mfa";
import { mfaCodeSchema, mfaDisableSchema } from "@/lib/validators/mfa";

export type MfaFormState = { error?: string };

function messageOf(error: unknown) {
  if (error instanceof AuthError) return error.message;
  return "Terjadi kesalahan pada server. Coba lagi.";
}

export async function startMfaSetupForProfileAction() {
  const user = await requireInternalUser();

  try {
    await startMfaSetup(user.id);
  } catch (error) {
    if (!(error instanceof AuthError)) throw error;
  }

  redirect("/profile/mfa");
}

export async function enableMfaAction(
  _state: MfaFormState,
  formData: FormData,
): Promise<MfaFormState> {
  const parsed = mfaCodeSchema.safeParse({ code: formData.get("code") });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Kode autentikator tidak valid.",
    };
  }

  const user = await requireInternalUser();

  try {
    await enableMfa(user.id, parsed.data.code);
  } catch (error) {
    if (!(error instanceof AuthError)) {
      console.error("Aktivasi MFA gagal:", error);
    }
    return { error: messageOf(error) };
  }

  redirect("/profile?saved=mfa-enabled");
}

export async function disableMfaAction(
  _state: MfaFormState,
  formData: FormData,
): Promise<MfaFormState> {
  const parsed = mfaDisableSchema.safeParse({
    password: formData.get("password"),
    code: formData.get("code"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  }

  const user = await requireInternalUser();

  if (user.mfaRequired) {
    return {
      error:
        "MFA wajib untuk peran Anda sehingga tidak dapat dinonaktifkan.",
    };
  }

  try {
    await disableMfa(user.id, parsed.data);
  } catch (error) {
    if (!(error instanceof AuthError)) {
      console.error("Menonaktifkan MFA gagal:", error);
    }
    return { error: messageOf(error) };
  }

  redirect("/profile?saved=mfa-disabled");
}

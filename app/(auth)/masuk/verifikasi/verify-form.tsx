"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CopyButton } from "@/components/ui/copy-button";
import { useToast } from "@/components/ui/alert";
import { verifyMfaAction, type MfaVerifyState } from "./actions";

const initialState: MfaVerifyState = {};

export function MfaCodeForm({
  next,
  mode,
  secret,
  otpauthUri,
}: {
  next?: string;
  mode: "verify" | "setup";
  secret?: string | null;
  otpauthUri?: string | null;
}) {
  const [state, action, pending] = useActionState<MfaVerifyState, FormData>(
    verifyMfaAction,
    initialState,
  );
  const { showToast } = useToast();

  useEffect(() => {
    if (state.error) showToast(state.error, "error");
  }, [state, showToast]);

  return (
    <div className="space-y-5">
      {mode === "setup" && secret ? (
        <div className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm">
          <p className="font-medium text-zinc-800">
            Hubungkan aplikasi autentikator Anda terlebih dahulu.
          </p>
          <p className="text-zinc-600">
            Buka Google Authenticator, Microsoft Authenticator, atau aplikasi
            TOTP lain, lalu masukkan secret berikut.
          </p>
          <div className="flex items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 py-2">
            <code className="flex-1 break-all font-mono text-xs text-zinc-800">
              {secret}
            </code>
            <CopyButton value={secret} label="Salin secret MFA" />
          </div>
          {otpauthUri ? (
            <details className="text-xs text-zinc-600">
              <summary className="cursor-pointer font-medium text-zinc-700">
                Tampilkan tautan otpauth
              </summary>
              <div className="mt-2 flex items-start gap-2 rounded-md border border-zinc-200 bg-white px-3 py-2">
                <code className="flex-1 break-all font-mono text-[11px] text-zinc-700">
                  {otpauthUri}
                </code>
                <CopyButton value={otpauthUri} label="Salin tautan otpauth" />
              </div>
            </details>
          ) : null}
          <p className="text-xs text-zinc-500">
            Setelah perangkat terhubung, masukkan kode 6 digit yang tampil untuk
            mengaktifkan MFA dan melanjutkan masuk.
          </p>
        </div>
      ) : (
        <p className="text-sm text-zinc-600">
          Buka aplikasi autentikator Anda, lalu masukkan kode 6 digit untuk
          melanjutkan.
        </p>
      )}

      <form action={action} className="space-y-5">
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <Input
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          label="Kode autentikator"
          placeholder="123456"
          hint="Kode berlaku sekitar 30 detik."
        />
        <Button type="submit" disabled={pending} className="w-full">
          {pending
            ? "Memverifikasi..."
            : mode === "setup"
              ? "Aktifkan MFA & masuk"
              : "Verifikasi & masuk"}
        </Button>
      </form>
    </div>
  );
}

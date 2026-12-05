"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CopyButton } from "@/components/ui/copy-button";
import { useToast } from "@/components/ui/alert";
import {
  disableMfaAction,
  enableMfaAction,
  type MfaFormState,
} from "./actions";

const initialState: MfaFormState = {};

export function MfaSetupForm({
  secret,
  otpauthUri,
}: {
  secret: string;
  otpauthUri: string | null;
}) {
  const [state, action, pending] = useActionState<MfaFormState, FormData>(
    enableMfaAction,
    initialState,
  );
  const { showToast } = useToast();

  useEffect(() => {
    if (state.error) showToast(state.error, "error");
  }, [state, showToast]);

  return (
    <div className="space-y-5">
      <div className="space-y-3 border-b border-zinc-200 pb-5 text-sm">
        <p className="font-medium text-zinc-800">
          Hubungkan aplikasi autentikator Anda.
        </p>
        <p className="text-zinc-600">
          Buka Google Authenticator, Microsoft Authenticator, atau aplikasi TOTP
          lain, lalu masukkan secret berikut.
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
      </div>

      <form action={action} noValidate className="space-y-4">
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
        />
        <Button type="submit" disabled={pending}>
          {pending ? "Mengaktifkan..." : "Aktifkan MFA"}
        </Button>
      </form>
    </div>
  );
}

export function MfaDisableForm() {
  const [state, action, pending] = useActionState<MfaFormState, FormData>(
    disableMfaAction,
    initialState,
  );
  const { showToast } = useToast();

  useEffect(() => {
    if (state.error) showToast(state.error, "error");
  }, [state, showToast]);

  return (
    <form action={action} noValidate className="space-y-4">
      <Input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        label="Kata sandi"
        placeholder="Masukkan kata sandi"
      />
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
      />
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? "Menonaktifkan..." : "Nonaktifkan MFA"}
      </Button>
    </form>
  );
}

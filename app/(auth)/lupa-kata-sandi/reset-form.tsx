"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { Input } from "@/components/form/input";
import { useToast } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  requestResetAction,
  resetPasswordAction,
  type ResetState,
} from "./actions";

const initialState: ResetState = { step: "email" };

export function ResetForm() {
  const [requestState, requestAction, requesting] = useActionState(
    requestResetAction,
    initialState,
  );
  const [resetState, resetAction, resetting] = useActionState(
    resetPasswordAction,
    initialState,
  );
  const [cooldown, setCooldown] = useState(0);
  const { showToast } = useToast();

  useEffect(() => {
    if (requestState.error) {
      showToast(requestState.error, "error");
    } else if (requestState.notice) {
      showToast(requestState.notice, "info");
    }
  }, [requestState, showToast]);

  useEffect(() => {
    if (resetState.error) showToast(resetState.error, "error");
  }, [resetState, showToast]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  if (requestState.step === "email") {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-semibold text-zinc-900">
            Lupa kata sandi?
          </h1>
          <p className="mt-2 text-sm leading-6 text-zinc-600">
            Masukkan email akun Anda. Kami akan mengirim kode verifikasi 6 digit
            untuk mengatur ulang kata sandi.
          </p>
        </div>

        <form
          action={requestAction}
          onSubmit={() => setCooldown(60)}
          noValidate
          className="space-y-5"
        >
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="nama@email.com"
            label="Email"
          />
          <Button type="submit" disabled={requesting} className="w-full">
            {requesting ? "Mengirim..." : "Kirim kode verifikasi"}
          </Button>
        </form>

        <p className="text-center text-sm text-zinc-600">
          Ingat kata sandi?{" "}
          <Link href="/masuk" className="font-medium text-blue-700 hover:underline">
            Kembali ke halaman masuk
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-zinc-900">Verifikasi kode</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-600">
          Masukkan kode 6 digit yang dikirim ke{" "}
          <span className="font-medium text-zinc-800">{requestState.email}</span>{" "}
          dan kata sandi baru Anda.
        </p>
      </div>

      <form action={resetAction} noValidate className="space-y-5">
        <input type="hidden" name="email" value={requestState.email ?? ""} />
        <Input
          id="code"
          name="code"
          label="Kode verifikasi"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          pattern="\d{6}"
          required
          placeholder="123456"
          hint="Kode 6 digit dari email."
        />
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          required
          placeholder="Minimal 8 karakter"
          label="Kata sandi baru"
          hint="Minimal 8 karakter."
        />
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          required
          placeholder="Ulangi kata sandi baru"
          label="Konfirmasi kata sandi baru"
        />
        <Button type="submit" disabled={resetting} className="w-full">
          {resetting ? "Menyimpan..." : "Simpan kata sandi baru"}
        </Button>
      </form>

      <form action={requestAction} onSubmit={() => setCooldown(60)} noValidate>
        <input type="hidden" name="email" value={requestState.email ?? ""} />
        <Button
          type="submit"
          variant="secondary"
          size="sm"
          disabled={requesting || cooldown > 0}
          className="w-full"
        >
          {cooldown > 0
            ? `Kirim ulang dalam ${cooldown} detik`
            : requesting
              ? "Mengirim..."
              : "Kirim ulang kode"}
        </Button>
      </form>

      <p className="text-center text-sm text-zinc-600">
        <Link href="/masuk" className="font-medium text-blue-700 hover:underline">
          Kembali ke halaman masuk
        </Link>
      </p>
    </div>
  );
}

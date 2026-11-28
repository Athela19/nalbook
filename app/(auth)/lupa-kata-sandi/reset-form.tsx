"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  requestResetAction,
  verifyCodeAction,
  resetPasswordAction,
  type ResetState,
} from "./actions";

const initialState: ResetState = { step: "email" };

export function ResetForm() {
  const [state, formAction, pending] = useActionState(
    async (prevState: ResetState, formData: FormData) => {
      if (prevState.step === "email") {
        return requestResetAction(prevState, formData);
      }
      if (prevState.step === "verify_code") {
        return verifyCodeAction(prevState, formData);
      }
      return resetPasswordAction(prevState, formData);
    },
    initialState,
  );

  const [cooldown, setCooldown] = useState(0);
  const { showToast } = useToast();

  useEffect(() => {
    if (state.error) {
      showToast(state.error, "error");
    } else if (state.notice) {
      showToast(state.notice, "info");
    }
  }, [state.error, state.notice, showToast]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  if (state.step === "email") {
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
          action={formAction}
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
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? "Mengirim..." : "Kirim kode verifikasi"}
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

  if (state.step === "verify_code") {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-semibold text-zinc-900">Verifikasi kode</h1>
          <p className="mt-2 text-sm leading-6 text-zinc-600">
            Masukkan kode 6 digit yang dikirim ke{" "}
            <span className="font-medium text-zinc-800">{state.email}</span>.
          </p>
        </div>

        <form action={formAction} noValidate className="space-y-5">
          <input type="hidden" name="email" value={state.email ?? ""} />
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
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? "Memverifikasi..." : "Verifikasi kode"}
          </Button>
        </form>

        <form action={formAction} onSubmit={() => setCooldown(60)} noValidate>
          <input type="hidden" name="email" value={state.email ?? ""} />
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            disabled={pending || cooldown > 0}
            className="w-full"
          >
            {cooldown > 0
              ? `Kirim ulang dalam ${cooldown} detik`
              : pending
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

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-zinc-900">Buat kata sandi baru</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-600">
          Masukkan kata sandi baru untuk akun{" "}
          <span className="font-medium text-zinc-800">{state.email}</span>.
        </p>
      </div>

      <form action={formAction} noValidate className="space-y-5">
        <input type="hidden" name="email" value={state.email ?? ""} />
        <input type="hidden" name="code" value={state.code ?? ""} />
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
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Menyimpan..." : "Simpan kata sandi baru"}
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

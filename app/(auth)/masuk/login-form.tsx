"use client";

import Link from "next/link";
import { useActionState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { WhatsAppLink } from "@/components/ui/whatsapp-link";
import { loginAction, type LoginState } from "./actions";

export function LoginForm({
  next,
  idempotencyKey,
}: {
  next?: string;
  idempotencyKey: string;
}) {
  const [state, action, pending] = useActionState<LoginState, FormData>(
    loginAction,
    {},
  );
  const { showToast } = useToast();

  useEffect(() => {
    if (!state.error) return;

    if (state.error.includes("Hubungi admin")) {
      showToast(
        <>
          {state.error.replace("Hubungi admin.", "").trim()}{" "}
          <WhatsAppLink
            message="Halo Admin nalbook, akun saya tidak aktif dan saya butuh bantuan."
            className="font-semibold underline"
          >
            Hubungi admin via WhatsApp
          </WhatsAppLink>
        </>,
        "error",
      );
      return;
    }

    showToast(state.error, "error");
  }, [state, showToast]);

  return (
    <form action={action} noValidate className="space-y-5">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <input
        type="hidden"
        name="idempotencyKey"
        value={idempotencyKey}
      />

      <Input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        required
        placeholder="nama@email.com"
        label="Email"
      />

      <Input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        placeholder="Masukkan kata sandi"
        label="Kata sandi"
      />

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Memproses..." : "Masuk"}
      </Button>

      <p className="text-center text-sm text-zinc-600">
        Lupa kata sandi?{" "}
        <Link href="/lupa-kata-sandi" className="font-medium text-primary hover:underline">
          Atur ulang kata sandi
        </Link>
      </p>
    </form>
  );
}

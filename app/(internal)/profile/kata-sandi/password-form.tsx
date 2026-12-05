"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/alert";
import {
  changePasswordAction,
  type ChangePasswordState,
} from "./actions";

const initialState: ChangePasswordState = {};

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState<
    ChangePasswordState,
    FormData
  >(changePasswordAction, initialState);
  const { showToast } = useToast();

  useEffect(() => {
    if (state.error) showToast(state.error, "error");
  }, [state, showToast]);

  return (
    <form action={action} noValidate className="space-y-4">
      <Input
        id="currentPassword"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        required
        label="Kata sandi saat ini"
        placeholder="Masukkan kata sandi saat ini"
      />
      <Input
        id="password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        label="Kata sandi baru"
        placeholder="Minimal 8 karakter"
        hint="Gunakan kata sandi yang tidak dipakai di layanan lain."
      />
      <Input
        id="confirmPassword"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        required
        label="Konfirmasi kata sandi baru"
        placeholder="Ulangi kata sandi baru"
      />
      <Button type="submit" disabled={pending}>
        {pending ? "Menyimpan..." : "Simpan kata sandi"}
      </Button>
    </form>
  );
}

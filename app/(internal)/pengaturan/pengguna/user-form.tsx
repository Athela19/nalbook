"use client";

import Link from "next/link";
import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/alert";
import { createUserAction, updateUserAction, type UserFormState } from "./actions";

const initialState: UserFormState = {};

type UserFormProps = {
  roles: { id: string; name: string; code: string }[];
  user?: {
    id: string;
    name: string;
    email: string;
    roleId: string | null;
  };
};

export function UserForm({ roles, user }: UserFormProps) {
  const isEdit = Boolean(user);

  const [state, formAction, pending] = useActionState(
    user ? updateUserAction.bind(null, user.id) : createUserAction,
    initialState,
  );
  const { showToast } = useToast();

  useEffect(() => {
    if (state.error) showToast(state.error, "error");
  }, [state, showToast]);

  return (
    <form action={formAction} noValidate className="space-y-5">
      <Input
        id="name"
        name="name"
        label="Nama lengkap"
        required
        maxLength={100}
        defaultValue={user?.name}
        placeholder="contoh: Budi Santoso"
      />

      <Input
        id="email"
        name="email"
        type="email"
        label="Email"
        required
        maxLength={200}
        defaultValue={user?.email}
        placeholder="nama@nalbook.local"
        hint="Email dipakai untuk masuk dan menerima kode reset kata sandi."
      />

      {isEdit ? null : (
        <Input
          id="password"
          name="password"
          type="password"
          label="Kata sandi sementara"
          required
          minLength={8}
          maxLength={128}
          hint="Pengguna wajib mengganti kata sandi saat pertama kali masuk."
        />
      )}

      <Select
        id="roleId"
        name="roleId"
        label="Peran"
        required
        defaultValue={user?.roleId ?? ""}
        placeholder="Pilih peran"
        options={roles.map((role) => ({
          value: role.id,
          label: role.name,
        }))}
        hint="Setiap pengguna hanya memiliki satu peran."
      />

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending
            ? "Menyimpan..."
            : isEdit
              ? "Simpan perubahan"
              : "Simpan pengguna"}
        </Button>
        <Link
          href="/pengaturan/pengguna"
          className="text-sm font-medium text-zinc-600 hover:underline"
        >
          Batal
        </Link>
      </div>
    </form>
  );
}

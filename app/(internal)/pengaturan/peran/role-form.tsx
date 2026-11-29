"use client";

import Link from "next/link";
import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/alert";
import { PERMISSION_GROUPS } from "@/lib/auth/permissions";
import {
  createRoleAction,
  deleteRoleAction,
  updateRoleAction,
  type RoleFormState,
} from "./actions";

const initialState: RoleFormState = {};

type RoleFormProps = {
  role?: {
    id: string;
    code: string;
    name: string;
    permissions: string[];
  };
};

async function noopAction(): Promise<RoleFormState> {
  return initialState;
}

export function RoleForm({ role }: RoleFormProps) {
  const isEdit = Boolean(role);
  const isSuperAdmin = role?.code === "super_admin";

  const [state, formAction, pending] = useActionState(
    role
      ? updateRoleAction.bind(null, role.id)
      : createRoleAction,
    initialState,
  );
  const [deleteState, deleteAction, deleting] = useActionState(
    role ? deleteRoleAction.bind(null, role.id) : noopAction,
    initialState,
  );
  const { showToast } = useToast();

  useEffect(() => {
    if (state.error) showToast(state.error, "error");
  }, [state, showToast]);

  useEffect(() => {
    if (deleteState.error) showToast(deleteState.error, "error");
  }, [deleteState, showToast]);

  return (
    <div className="space-y-6">
      <form action={formAction} noValidate className="space-y-5">
        {role ? (
          <>
            <div className="space-y-2">
              <p className="block text-sm font-medium text-zinc-800">Kode peran</p>
              <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2.5 font-mono text-sm text-zinc-600">
                {role.code}
              </p>
              <p className="text-xs text-zinc-500">
                Kode peran tidak dapat diubah karena dipakai di dalam sistem.
              </p>
            </div>
          </>
        ) : (
          <Input
            id="code"
            name="code"
            label="Kode peran"
            required
            maxLength={50}
            placeholder="contoh: tax_manager"
            hint="Huruf kecil, angka, dan garis bawah. Tidak dapat diubah setelah disimpan."
          />
        )}

        <Input
          id="name"
          name="name"
          label="Nama peran"
          required
          maxLength={80}
          defaultValue={role?.name}
          placeholder="contoh: Tax Manager"
        />

        <fieldset className="space-y-4">
          <legend className="text-sm font-medium text-zinc-800">Izin</legend>
          {isSuperAdmin ? (
            <p className="text-xs text-zinc-500">
              Super Admin selalu memegang seluruh izin dan tidak dapat dikurangi.
            </p>
          ) : null}

          {PERMISSION_GROUPS.map((group) => (
            <div
              key={group.label}
              className="rounded-lg border border-zinc-200 bg-white p-4"
            >
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                {group.label}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {group.items.map((item) => (
                  <label
                    key={item.code}
                    className="flex items-start gap-2 text-sm text-zinc-700"
                  >
                    <input
                      type="checkbox"
                      name="permissions"
                      value={item.code}
                      defaultChecked={
                        isSuperAdmin || role?.permissions.includes(item.code)
                      }
                      disabled={isSuperAdmin}
                      className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-blue-700 focus:ring-blue-500"
                    />
                    <span>
                      {item.label}
                      <span className="block font-mono text-xs text-zinc-400">
                        {item.code}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </fieldset>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={pending}>
            {pending
              ? "Menyimpan..."
              : isEdit
                ? "Simpan perubahan"
                : "Simpan peran"}
          </Button>
          <Link
            href="/pengaturan/peran"
            className="text-sm font-medium text-zinc-600 hover:underline"
          >
            Batal
          </Link>
        </div>
      </form>

      {isEdit && !isSuperAdmin ? (
        <form
          action={deleteAction}
          onSubmit={(event) => {
            if (
              !window.confirm(
                "Hapus peran ini? Tindakan ini tidak dapat dibatalkan.",
              )
            ) {
              event.preventDefault();
            }
          }}
          className="border-t border-zinc-200 pt-5"
        >
          <Button
            type="submit"
            variant="secondary"
            disabled={deleting}
            className="text-red-600 hover:bg-red-50"
          >
            {deleting ? "Menghapus..." : "Hapus peran"}
          </Button>
        </form>
      ) : null}
    </div>
  );
}

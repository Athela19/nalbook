"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/alert";
import { setUserStatusAction, type UserFormState } from "./actions";

const initialState: UserFormState = {};

export function UserStatusToggle({
  userId,
  status,
  name,
}: {
  userId: string;
  status: "active" | "inactive" | "locked";
  name: string;
}) {
  const nextStatus = status === "active" ? "inactive" : "active";
  const [state, formAction, pending] = useActionState(
    setUserStatusAction.bind(null, userId, nextStatus),
    initialState,
  );
  const { showToast } = useToast();

  useEffect(() => {
    if (state.error) showToast(state.error, "error");
  }, [state, showToast]);

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        const message =
          nextStatus === "inactive"
            ? `Nonaktifkan pengguna ${name}? Semua sesinya akan dicabut.`
            : `Aktifkan kembali pengguna ${name}?`;
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      <Button
        type="submit"
        variant="secondary"
        disabled={pending}
        className={
          nextStatus === "inactive"
            ? "text-red-600 hover:bg-red-50"
            : "text-emerald-700 hover:bg-emerald-50"
        }
      >
        {pending
          ? "Memproses..."
          : nextStatus === "inactive"
            ? "Nonaktifkan"
            : "Aktifkan"}
      </Button>
    </form>
  );
}

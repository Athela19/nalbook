"use client";

import { useActionState, useEffect } from "react";
import { UserCheck, UserX } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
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
      <IconButton
        type="submit"
        icon={nextStatus === "inactive" ? UserX : UserCheck}
        label={
          nextStatus === "inactive"
            ? `Nonaktifkan ${name}`
            : `Aktifkan kembali ${name}`
        }
        title={nextStatus === "inactive" ? "Nonaktifkan" : "Aktifkan"}
        variant={nextStatus === "inactive" ? "danger" : "success"}
        size="sm"
        disabled={pending}
      />
    </form>
  );
}

"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth/current";
import { AuthError } from "@/lib/auth/errors";
import { requestMeta } from "@/lib/auth/request";
import { createUser, setUserStatus, updateUser } from "@/lib/auth/users";
import { createUserSchema, updateUserSchema } from "@/lib/validators/user";

export type UserFormState = { error?: string };

async function requireActor() {
  const user = await requirePermission("user.manage");
  const meta = requestMeta(await headers());
  return {
    userId: user.id,
    organizationId: user.organizationId,
    ip: meta.ip,
    requestId: meta.requestId,
  };
}

function messageOf(error: unknown) {
  if (error instanceof AuthError) return error.message;
  return "Terjadi kesalahan pada server. Coba lagi.";
}

export async function createUserAction(
  _prevState: UserFormState,
  formData: FormData,
): Promise<UserFormState> {
  const parsed = createUserSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    roleId: formData.get("roleId"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Data pengguna tidak valid.",
    };
  }

  const actor = await requireActor();
  const { roleId, ...profile } = parsed.data;

  try {
    await createUser({
      ...profile,
      roleId,
      organizationId: actor.organizationId,
      actor,
    });
  } catch (error) {
    if (!(error instanceof AuthError)) {
      console.error("Gagal membuat pengguna:", error);
    }
    return { error: messageOf(error) };
  }

  redirect("/pengaturan/pengguna?saved=created");
}

export async function updateUserAction(
  id: string,
  _prevState: UserFormState,
  formData: FormData,
): Promise<UserFormState> {
  const parsed = updateUserSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    roleId: formData.get("roleId"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Data pengguna tidak valid.",
    };
  }

  const actor = await requireActor();

  try {
    await updateUser({
      ...parsed.data,
      id,
      organizationId: actor.organizationId,
      actor,
    });
  } catch (error) {
    if (!(error instanceof AuthError)) {
      console.error("Gagal memperbarui pengguna:", error);
    }
    return { error: messageOf(error) };
  }

  redirect("/pengaturan/pengguna?saved=updated");
}

export async function setUserStatusAction(
  id: string,
  status: "active" | "inactive",
  _prevState: UserFormState,
  _formData: FormData,
): Promise<UserFormState> {
  void _prevState;
  void _formData;
  const actor = await requireActor();

  try {
    await setUserStatus({
      id,
      status,
      organizationId: actor.organizationId,
      actor,
    });
  } catch (error) {
    if (!(error instanceof AuthError)) {
      console.error("Gagal mengubah status pengguna:", error);
    }
    return { error: messageOf(error) };
  }

  redirect("/pengaturan/pengguna?saved=status");
}

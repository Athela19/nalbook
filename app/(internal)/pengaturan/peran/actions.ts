"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth/current";
import { AuthError } from "@/lib/auth/errors";
import { requestMeta } from "@/lib/auth/request";
import { createRole, deleteRole, updateRole } from "@/lib/auth/roles";
import { createRoleSchema, updateRoleSchema } from "@/lib/validators/role";

export type RoleFormState = { error?: string };

function readPermissions(formData: FormData) {
  return formData
    .getAll("permissions")
    .filter((value): value is string => typeof value === "string");
}

async function requireActor() {
  const user = await requirePermission("role.manage");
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

export async function createRoleAction(
  _prevState: RoleFormState,
  formData: FormData,
): Promise<RoleFormState> {
  const parsed = createRoleSchema.safeParse({
    code: formData.get("code"),
    name: formData.get("name"),
    permissions: readPermissions(formData),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Data peran tidak valid.",
    };
  }

  const actor = await requireActor();

  try {
    await createRole({ ...parsed.data, actor });
  } catch (error) {
    if (!(error instanceof AuthError)) {
      console.error("Gagal membuat peran:", error);
    }
    return { error: messageOf(error) };
  }

  redirect("/pengaturan/peran?saved=created");
}

export async function updateRoleAction(
  id: string,
  _prevState: RoleFormState,
  formData: FormData,
): Promise<RoleFormState> {
  const parsed = updateRoleSchema.safeParse({
    name: formData.get("name"),
    permissions: readPermissions(formData),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Data peran tidak valid.",
    };
  }

  const actor = await requireActor();

  try {
    await updateRole(id, { ...parsed.data, actor });
  } catch (error) {
    if (!(error instanceof AuthError)) {
      console.error("Gagal memperbarui peran:", error);
    }
    return { error: messageOf(error) };
  }

  redirect("/pengaturan/peran?saved=updated");
}

export async function deleteRoleAction(
  id: string,
  _prevState: RoleFormState,
  _formData: FormData,
): Promise<RoleFormState> {
  // Parameter state dan formData dibutuhkan oleh useActionState.
  void _prevState;
  void _formData;
  const actor = await requireActor();

  try {
    await deleteRole(id, actor);
  } catch (error) {
    if (!(error instanceof AuthError)) {
      console.error("Gagal menghapus peran:", error);
    }
    return { error: messageOf(error) };
  }

  redirect("/pengaturan/peran?saved=deleted");
}

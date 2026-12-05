import type { Metadata } from "next";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { ToastOnMount } from "@/components/auth/toast-on-mount";
import { AppShell } from "@/components/layout/appshell";
import { requirePermission } from "@/lib/auth/current";
import { listRoles } from "@/lib/auth/roles";
import { RoleManager } from "./role-manager";
import { parseRoleQuery } from "./role-params";

export const instant = false;

export const metadata: Metadata = {
  title: "Peran & Izin — nalbook",
  description: "Kelola peran dan izin akses pengguna nalbook.",
};

const savedMessages: Record<string, string> = {
  created: "Peran berhasil dibuat.",
  updated: "Peran berhasil diperbarui.",
  deleted: "Peran berhasil dihapus.",
};

export default async function PeranPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requirePermission("role.manage");
  const roles = await listRoles();
  const raw = await searchParams;
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") params.set(key, value);
  }

  const savedKey = params.get("saved");

  return (
    <AppShell
      currentPath="/pengaturan/peran"
      userName={user.name}
      userEmail={user.email}
      roles={user.roles}
    >
      <SessionRefresher />
      {savedKey && savedMessages[savedKey] ? (
        <ToastOnMount message={savedMessages[savedKey]} />
      ) : null}
      <div className="h-full">
        <RoleManager initialRoles={roles} initialQuery={parseRoleQuery(params)} />
      </div>
    </AppShell>
  );
}

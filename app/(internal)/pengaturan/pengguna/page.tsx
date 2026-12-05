import type { Metadata } from "next";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { ToastOnMount } from "@/components/auth/toast-on-mount";
import { AppShell } from "@/components/layout/appshell";
import { requirePermission } from "@/lib/auth/current";
import { listUsers } from "@/lib/auth/users";
import { UserManager } from "./user-manager";
import { parseUserQuery } from "./user-params";

export const instant = false;

export const metadata: Metadata = {
  title: "Pengguna — nalbook",
  description: "Kelola pengguna internal nalbook.",
};

const savedMessages: Record<string, string> = {
  created: "Pengguna berhasil dibuat.",
  updated: "Pengguna berhasil diperbarui.",
  status: "Status pengguna berhasil diubah.",
};

export default async function PenggunaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requirePermission("user.manage");
  const users = await listUsers(user.organizationId);
  const raw = await searchParams;
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") params.set(key, value);
  }

  const savedKey = params.get("saved");

  return (
    <AppShell
      currentPath="/pengaturan/pengguna"
      userName={user.name}
      userEmail={user.email}
      roles={user.roles}
    >
      <SessionRefresher />
      {savedKey && savedMessages[savedKey] ? (
        <ToastOnMount message={savedMessages[savedKey]} />
      ) : null}
      <div className="h-full">
        <UserManager initialUsers={users} initialQuery={parseUserQuery(params)} />
      </div>
    </AppShell>
  );
}

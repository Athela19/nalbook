import type { Metadata } from "next";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { AppShell } from "@/components/layout/appshell";
import { PageShell } from "@/components/data/page-shell";
import { requirePermission } from "@/lib/auth/current";
import { listRoles } from "@/lib/auth/roles";
import { UserForm } from "../user-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Tambah Pengguna — nalbook",
};

export default async function PenggunaBaruPage() {
  const user = await requirePermission("user.manage");
  const roles = await listRoles();

  return (
    <AppShell
      currentPath="/pengaturan/pengguna"
      userName={user.name}
      userEmail={user.email}
      roles={user.roles}
    >
      <SessionRefresher />
      <PageShell
        title="Tambah pengguna"
        description="Buat akun staf internal dan pilih perannya."
        back={{ href: "/pengaturan/pengguna", label: "Kembali ke daftar pengguna" }}
      >
        <UserForm roles={roles} />
      </PageShell>
    </AppShell>
  );
}

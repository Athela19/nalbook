import type { Metadata } from "next";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { AppShell } from "@/components/layout/appshell";
import { PageShell } from "@/components/data/page-shell";
import { requirePermission } from "@/lib/auth/current";
import { RoleForm } from "../role-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Tambah Peran — nalbook",
};

export default async function PeranBaruPage() {
  const user = await requirePermission("role.manage");

  return (
    <AppShell
      currentPath="/pengaturan/peran"
      userName={user.name}
      userEmail={user.email}
      roles={user.roles}
    >
      <SessionRefresher />
      <PageShell
        title="Tambah peran"
        description="Tentukan nama, kode unik, dan izin yang dimiliki peran ini."
        back={{ href: "/pengaturan/peran", label: "Kembali ke daftar peran" }}
        width="max-w-3xl"
      >
        <RoleForm />
      </PageShell>
    </AppShell>
  );
}

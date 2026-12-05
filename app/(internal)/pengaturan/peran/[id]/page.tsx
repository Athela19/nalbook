import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { AppShell } from "@/components/layout/appshell";
import { PageShell } from "@/components/data/page-shell";
import { requirePermission } from "@/lib/auth/current";
import { getRole } from "@/lib/auth/roles";
import { RoleForm } from "../role-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Ubah Peran — nalbook",
};

export default async function UbahPeranPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requirePermission("role.manage");
  const { id } = await params;
  const role = await getRole(id);

  if (!role) notFound();

  return (
    <AppShell
      currentPath="/pengaturan/peran"
      userName={user.name}
      userEmail={user.email}
      roles={user.roles}
    >
      <SessionRefresher />
      <PageShell
        title="Ubah peran"
        description={`Peran ini dipakai oleh ${role.userCount} pengguna.`}
        back={{ href: "/pengaturan/peran", label: "Kembali ke daftar peran" }}
        width="max-w-3xl"
      >
        <RoleForm role={role} />
      </PageShell>
    </AppShell>
  );
}

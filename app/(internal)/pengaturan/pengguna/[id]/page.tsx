import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { AppShell } from "@/components/layout/appshell";
import { PageShell } from "@/components/data/page-shell";
import { requirePermission } from "@/lib/auth/current";
import { listRoles } from "@/lib/auth/roles";
import { getUser } from "@/lib/auth/users";
import { UserForm } from "../user-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Ubah Pengguna — nalbook",
};

export default async function UbahPenggunaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requirePermission("user.manage");
  const { id } = await params;
  const [target, roles] = await Promise.all([getUser(user.organizationId, id), listRoles()]);

  if (!target) notFound();

  return (
    <AppShell
      currentPath="/pengaturan/pengguna"
      userName={user.name}
      userEmail={user.email}
      roles={user.roles}
    >
      <SessionRefresher />
      <PageShell
        title="Ubah pengguna"
        description="Perbarui nama, email, atau peran pengguna."
        back={{ href: "/pengaturan/pengguna", label: "Kembali ke daftar pengguna" }}
      >
        <UserForm
          roles={roles}
          user={{
            id: target.id,
            name: target.name,
            email: target.email,
            roleId: target.roleId,
          }}
        />
      </PageShell>
    </AppShell>
  );
}

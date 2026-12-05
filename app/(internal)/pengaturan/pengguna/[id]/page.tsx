import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { AppShell } from "@/components/layout/appshell";
import { Card } from "@/components/ui/card";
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
  const [target, roles] = await Promise.all([
    getUser(user.organizationId, id),
    listRoles(),
  ]);

  if (!target) notFound();

  return (
    <AppShell
      currentPath="/pengaturan/pengguna"
      userName={user.name}
      userEmail={user.email}
      roles={user.roles}
    >
      <SessionRefresher />
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          href="/pengaturan/pengguna"
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke daftar pengguna
        </Link>

        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">
            Ubah pengguna
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            Perbarui nama, email, atau peran pengguna.
          </p>
        </div>

        <Card className="p-6">
          <UserForm
            roles={roles}
            user={{
              id: target.id,
              name: target.name,
              email: target.email,
              roleId: target.roleId,
            }}
          />
        </Card>
      </div>
    </AppShell>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { AppShell } from "@/components/layout/appshell";
import { Card } from "@/components/ui/card";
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
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          href="/pengaturan/peran"
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke daftar peran
        </Link>

        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">
            Ubah peran
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            Peran ini dipakai oleh {role.userCount} pengguna.
          </p>
        </div>

        <Card className="p-6">
          <RoleForm role={role} />
        </Card>
      </div>
    </AppShell>
  );
}

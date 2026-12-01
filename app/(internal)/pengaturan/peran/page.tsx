import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { ToastOnMount } from "@/components/auth/toast-on-mount";
import { AppShell } from "@/components/layout/appshell";
import { Card } from "@/components/ui/card";
import { SimpleTable } from "@/components/data/simple-table";
import type { SimpleTableColumn } from "@/components/data/simple-table";
import { requirePermission } from "@/lib/auth/current";
import { listRoles } from "@/lib/auth/roles";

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
  searchParams: Promise<{ saved?: string | string[] }>;
}) {
  const user = await requirePermission("role.manage");
  const roles = await listRoles();
  const { saved } = await searchParams;
  const savedKey = typeof saved === "string" ? saved : undefined;

  const roleColumns: SimpleTableColumn<(typeof roles)[number]>[] = [
    {
      key: "name",
      header: "Nama peran",
      render: (role) => <span className="font-medium text-zinc-900">{role.name}</span>,
    },
    {
      key: "code",
      header: "Kode",
      render: (role) => (
        <code className="rounded bg-zinc-100 px-2 py-1 text-xs text-zinc-600">{role.code}</code>
      ),
    },
    {
      key: "permissions",
      header: "Izin",
      render: (role) => (
        <span className="text-zinc-600">{role.permissions.length} izin</span>
      ),
    },
    {
      key: "users",
      header: "Pengguna",
      render: (role) => (
        <span className="text-zinc-600">{role.userCount} pengguna</span>
      ),
    },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      render: (role) => (
        <Link
          href={`/pengaturan/peran/${role.id}`}
          className="font-medium text-primary hover:underline"
        >
          Ubah
        </Link>
      ),
    },
  ];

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

      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-zinc-900">
              Peran &amp; Izin
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Setiap pengguna memiliki satu peran. Atur izin yang melekat pada
              setiap peran di sini.
            </p>
          </div>
          <Link
            href="/pengaturan/peran/baru"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            <Plus className="h-4 w-4" />
            Tambah peran
          </Link>
        </div>

        <Card className="overflow-hidden">
          {roles.length === 0 ? (
            <p className="p-6 text-sm text-zinc-500">
              Belum ada peran. Tambahkan peran pertama.
            </p>
          ) : (
            <SimpleTable
              rows={roles}
              columns={roleColumns}
              ariaLabel="Daftar peran"
              rowClassName="hover:bg-zinc-50"
            />
          )}
        </Card>
      </div>
    </AppShell>
  );
}

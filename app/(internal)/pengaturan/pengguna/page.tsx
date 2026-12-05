import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { ToastOnMount } from "@/components/auth/toast-on-mount";
import { AppShell } from "@/components/layout/appshell";
import { Card } from "@/components/ui/card";
import { SimpleTable } from "@/components/data/simple-table";
import type { SimpleTableColumn } from "@/components/data/simple-table";
import { StatusDot, type StatusTone } from "@/components/data/status-dot";
import { requirePermission } from "@/lib/auth/current";
import { listUsers } from "@/lib/auth/users";
import type { ManagedUser } from "@/lib/auth/users";
import { UserStatusToggle } from "./user-status-toggle";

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

const statusLabel: Record<ManagedUser["status"], { label: string; tone: StatusTone }> = {
  active: { label: "Aktif", tone: "active" },
  inactive: { label: "Nonaktif", tone: "inactive" },
  locked: { label: "Terkunci", tone: "warning" },
};

function formatLastLogin(value: Date | null) {
  if (!value) return "Belum pernah";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

export default async function PenggunaPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string | string[] }>;
}) {
  const user = await requirePermission("user.manage");
  const users = await listUsers(user.organizationId);
  const { saved } = await searchParams;
  const savedKey = typeof saved === "string" ? saved : undefined;

  const columns: SimpleTableColumn<ManagedUser>[] = [
    {
      key: "name",
      header: "Nama",
      render: (item) => (
        <div>
          <p className="font-medium text-zinc-900">{item.name}</p>
          <p className="text-xs text-zinc-500">{item.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Peran",
      render: (item) => (
        <span className="text-zinc-600">{item.roleName ?? "Belum ada peran"}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (item) => (
        <StatusDot
          tone={statusLabel[item.status].tone}
          label={statusLabel[item.status].label}
        />
      ),
    },
    {
      key: "lastLogin",
      header: "Terakhir masuk",
      render: (item) => (
        <span className="text-zinc-600">{formatLastLogin(item.lastLoginAt)}</span>
      ),
    },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      render: (item) => (
        <div className="flex items-center justify-end gap-3">
          <Link
            href={`/pengaturan/pengguna/${item.id}`}
            className="font-medium text-primary hover:underline"
          >
            Ubah
          </Link>
          <UserStatusToggle
            userId={item.id}
            status={item.status}
            name={item.name}
          />
        </div>
      ),
    },
  ];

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

      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-zinc-900">
              Pengguna
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Kelola akun staf internal, peran, dan status akses.
            </p>
          </div>
          <Link
            href="/pengaturan/pengguna/baru"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            <Plus className="h-4 w-4" />
            Tambah pengguna
          </Link>
        </div>

        <Card className="overflow-hidden">
          {users.length === 0 ? (
            <p className="p-6 text-sm text-zinc-500">
              Belum ada pengguna. Tambahkan pengguna pertama.
            </p>
          ) : (
            <SimpleTable
              rows={users}
              columns={columns}
              ariaLabel="Daftar pengguna"
              rowClassName="hover:bg-zinc-50"
            />
          )}
        </Card>
      </div>
    </AppShell>
  );
}

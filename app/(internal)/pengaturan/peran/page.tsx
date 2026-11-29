import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { ToastOnMount } from "@/components/auth/toast-on-mount";
import { AppShell } from "@/components/layout/appshell";
import { Card } from "@/components/ui/card";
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
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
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
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Nama peran</th>
                    <th className="px-4 py-3 font-semibold">Kode</th>
                    <th className="px-4 py-3 font-semibold">Izin</th>
                    <th className="px-4 py-3 font-semibold">Pengguna</th>
                    <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {roles.map((role) => (
                    <tr key={role.id} className="hover:bg-zinc-50">
                      <td className="px-4 py-3 font-medium text-zinc-900">
                        {role.name}
                      </td>
                      <td className="px-4 py-3">
                        <code className="rounded bg-zinc-100 px-2 py-1 text-xs text-zinc-600">
                          {role.code}
                        </code>
                      </td>
                      <td className="px-4 py-3 text-zinc-600">
                        {role.permissions.length} izin
                      </td>
                      <td className="px-4 py-3 text-zinc-600">
                        {role.userCount} pengguna
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/pengaturan/peran/${role.id}`}
                          className="font-medium text-blue-700 hover:underline"
                        >
                          Ubah
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}

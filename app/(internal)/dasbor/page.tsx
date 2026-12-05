import type { Metadata } from "next";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { AppShell } from "@/components/layout/appshell";
import { PageShell } from "@/components/data/page-shell";
import { requireInternalUser } from "@/lib/auth/current";

export const instant = false;

export const metadata: Metadata = {
  title: "Dasbor — nalbook",
};

const roleLabels: Record<string, string> = {
  super_admin: "Super Admin",
  director_partner: "Director / Partner",
  tax_manager: "Tax Manager",
  tax_consultant: "Tax Consultant",
  accounting_staff: "Accounting Staff",
  reviewer: "Reviewer",
  finance_staff: "Finance Staff",
  auditor: "Auditor",
};

export default async function DasborPage() {
  const user = await requireInternalUser();

  return (
    <AppShell currentPath="/dasbor" userName={user.name} userEmail={user.email} roles={user.roles}>
      <SessionRefresher />
      <PageShell
        title="Dasbor"
        description="Informasi akun dan akses Anda."
        width="max-w-5xl"
      >
        <section className="border-b border-zinc-200 pb-6">
          <p className="text-sm text-zinc-600">Selamat datang,</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
            {user.name}
          </h2>
          <p className="mt-1 text-sm text-zinc-600">{user.email}</p>
        </section>

        <section className="pt-6">
          <h2 className="text-sm font-medium text-zinc-800">Peran Anda</h2>
          <p className="mt-2 text-sm text-zinc-600">
            {user.roles.map((role) => roleLabels[role] ?? role).join(" · ") || "Belum ada peran"}
          </p>
        </section>
      </PageShell>
    </AppShell>
  );
}

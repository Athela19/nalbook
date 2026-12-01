import type { Metadata } from "next";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { AppShell } from "@/components/layout/appshell";
import { Card } from "@/components/ui/card";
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
      <div className="mx-auto max-w-5xl">
        <h2 className="text-2xl font-bold tracking-tight text-zinc-900 mb-6">Dasbor Utama</h2>
        <Card className="p-6">
          <p className="text-sm text-zinc-500">Selamat datang, {user.name}</p>
          <p className="mt-1 text-sm text-zinc-600">{user.email}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {user.roles.map((role) => (
              <span
                key={role}
                className="rounded-full bg-primary-soft px-3 py-1 text-xs font-medium text-primary"
              >
                {roleLabels[role] ?? role}
              </span>
            ))}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}

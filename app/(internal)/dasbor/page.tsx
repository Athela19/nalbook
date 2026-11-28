import type { Metadata } from "next";
import { logoutAction } from "@/app/actions/logout";
import { BrandLockup } from "@/components/brand/brand-lockup";
import { SessionRefresher } from "@/components/auth/session-refresher";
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
    <main className="min-h-screen bg-zinc-50">
      <SessionRefresher />
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div>
            <BrandLockup size="md" className="h-auto" />
            <p className="mt-1 text-sm text-zinc-600">Area internal</p>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100"
            >
              Keluar
            </button>
          </form>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <p className="text-sm text-zinc-500">Selamat datang, {user.name}</p>
          <p className="mt-1 text-sm text-zinc-600">{user.email}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {user.roles.map((role) => (
              <span
                key={role}
                className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700"
              >
                {roleLabels[role] ?? role}
              </span>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
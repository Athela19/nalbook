import type { Metadata } from "next";
import { logoutAction } from "@/app/actions/logout";
import { BrandLockup } from "@/components/brand/brand-lockup";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { requireClientUser } from "@/lib/auth/current";

export const instant = false;

export const metadata: Metadata = {
  title: "Portal Klien — nalbook",
};

export default async function PortalPage() {
  const user = await requireClientUser();

  return (
    <main className="min-h-screen bg-zinc-50">
      <SessionRefresher />
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <div>
            <BrandLockup size="md" className="h-auto" />
            <p className="mt-1 text-sm text-zinc-600">Portal klien</p>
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

      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h1 className="text-xl font-semibold text-zinc-900">
            Selamat datang, {user.name}
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            Portal klien akan menampilkan laporan yang sudah disetujui dan dokumen yang dibagikan.
          </p>
        </section>
      </div>
    </main>
  );
}
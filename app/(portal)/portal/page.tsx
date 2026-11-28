import type { Metadata } from "next";
import { logoutAction } from "@/app/actions/logout";
import { BrandLockup } from "@/components/brand/brand-lockup";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
            <Button type="submit" variant="secondary" size="sm">
              Keluar
            </Button>
          </form>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <Card className="p-6">
          <h1 className="text-xl font-semibold text-zinc-900">
            Selamat datang, {user.name}
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            Portal klien akan menampilkan laporan yang sudah disetujui dan dokumen yang dibagikan.
          </p>
        </Card>
      </div>
    </main>
  );
}

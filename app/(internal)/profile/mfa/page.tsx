import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { AppShell } from "@/components/layout/appshell";
import { PageShell } from "@/components/data/page-shell";
import { requireInternalUser } from "@/lib/auth/current";
import { getMfaState } from "@/lib/auth/mfa";
import { MfaSetupForm } from "./mfa-forms";

export const instant = false;

export const metadata: Metadata = {
  title: "Siapkan MFA — nalbook",
  description: "Hubungkan aplikasi autentikator untuk keamanan akun.",
};

export default async function SiapkanMfaPage() {
  const user = await requireInternalUser();
  const state = await getMfaState(user.id, user.permissions);

  if (state.enabled || !state.secret) redirect("/profile");

  return (
    <AppShell
      currentPath="/profile"
      userName={user.name}
      userEmail={user.email}
      roles={user.roles}
    >
      <SessionRefresher />
      <PageShell
        title="Siapkan MFA"
        description="Lindungi akun Anda dengan kode autentikator 6 digit."
        back={{ href: "/profile", label: "Kembali ke profil" }}
      >
        <p className="mb-6 flex items-start gap-2 text-sm text-zinc-600">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" strokeWidth={2} />
          Setelah MFA aktif, Anda akan diminta kode autentikator setiap kali masuk dan saat
          sesi diperbarui.
        </p>
        <MfaSetupForm secret={state.secret} otpauthUri={state.otpauthUri} />
      </PageShell>
    </AppShell>
  );
}

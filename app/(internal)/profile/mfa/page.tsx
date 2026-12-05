import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { AppShell } from "@/components/layout/appshell";
import { Card } from "@/components/ui/card";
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
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          href="/profile"
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke profil
        </Link>

        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">
            Siapkan MFA
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            Lindungi akun Anda dengan kode autentikator 6 digit.
          </p>
        </div>

        <Card className="p-6">
          <div className="mb-5 flex items-start gap-3 rounded-lg border border-primary/20 bg-primary-soft p-3 text-sm text-primary">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Setelah MFA aktif, Anda akan diminta kode autentikator setiap kali
              masuk dan saat sesi diperbarui.
            </p>
          </div>
          <MfaSetupForm
            secret={state.secret}
            otpauthUri={state.otpauthUri}
          />
        </Card>
      </div>
    </AppShell>
  );
}

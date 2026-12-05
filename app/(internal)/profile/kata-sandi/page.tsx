import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, KeyRound, ShieldAlert } from "lucide-react";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { AppShell } from "@/components/layout/appshell";
import { Card } from "@/components/ui/card";
import { requireInternalUserForPasswordChange } from "@/lib/auth/current";
import { ChangePasswordForm } from "./password-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Ubah Kata Sandi — nalbook",
  description: "Ubah kata sandi akun Anda.",
};

export default async function UbahKataSandiPage() {
  const user = await requireInternalUserForPasswordChange();

  return (
    <AppShell
      currentPath="/profile"
      userName={user.name}
      userEmail={user.email}
      roles={user.roles}
    >
      <SessionRefresher />
      <div className="mx-auto max-w-2xl space-y-6">
        {!user.mustChangePassword ? (
          <Link
            href="/profile"
            className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke profil
          </Link>
        ) : null}

        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">
            Ubah kata sandi
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            Gunakan kata sandi yang kuat dan tidak dipakai di layanan lain.
          </p>
        </div>

        {user.mustChangePassword ? (
          <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Anda wajib mengganti kata sandi sebelum dapat membuka halaman
              lain. Setelah kata sandi diperbarui, Anda akan diarahkan ke
              profil.
            </p>
          </div>
        ) : null}

        <Card className="p-6">
          <div className="mb-5 flex items-start gap-3 rounded-lg border border-primary/20 bg-primary-soft p-3 text-sm text-primary">
            <KeyRound className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Masukkan kata sandi saat ini untuk memastikan perubahan dilakukan
              oleh pemilik akun.
            </p>
          </div>
          <ChangePasswordForm />
        </Card>
      </div>
    </AppShell>
  );
}

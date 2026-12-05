import type { Metadata } from "next";
import { ShieldAlert } from "lucide-react";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { AppShell } from "@/components/layout/appshell";
import { PageShell } from "@/components/data/page-shell";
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
      <PageShell
        title="Ubah kata sandi"
        description="Gunakan kata sandi yang kuat dan tidak dipakai di layanan lain."
        back={
          user.mustChangePassword
            ? undefined
            : { href: "/profile", label: "Kembali ke profil" }
        }
      >
        {user.mustChangePassword ? (
          <p className="mb-6 flex items-start gap-2 text-sm text-amber-700">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
            Anda wajib mengganti kata sandi sebelum dapat membuka halaman lain. Setelah kata
            sandi diperbarui, Anda akan diarahkan ke profil.
          </p>
        ) : null}

        <p className="mb-6 text-sm text-zinc-600">
          Masukkan kata sandi saat ini untuk memastikan perubahan dilakukan oleh pemilik akun.
        </p>

        <ChangePasswordForm />
      </PageShell>
    </AppShell>
  );
}

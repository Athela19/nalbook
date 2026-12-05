import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound, ShieldCheck, ShieldOff } from "lucide-react";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { ToastOnMount } from "@/components/auth/toast-on-mount";
import { AppShell } from "@/components/layout/appshell";
import { PageShell } from "@/components/data/page-shell";
import { StatusDot } from "@/components/data/status-dot";
import { Button } from "@/components/ui/button";
import { requireInternalUser } from "@/lib/auth/current";
import { getMfaState } from "@/lib/auth/mfa";
import { MfaDisableForm } from "./mfa/mfa-forms";
import { startMfaSetupForProfileAction } from "./mfa/actions";

export const instant = false;

export const metadata: Metadata = {
  title: "Profil — nalbook",
  description: "Profil dan keamanan akun pengguna.",
};

const savedMessages: Record<string, string> = {
  "mfa-enabled": "MFA berhasil diaktifkan.",
  "mfa-disabled": "MFA berhasil dinonaktifkan.",
  "password-changed": "Kata sandi berhasil diperbarui.",
};

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string | string[] }>;
}) {
  const user = await requireInternalUser();
  const mfa = await getMfaState(user.id, user.permissions);
  const { saved } = await searchParams;
  const savedKey = typeof saved === "string" ? saved : undefined;

  return (
    <AppShell
      currentPath="/profile"
      userName={user.name}
      userEmail={user.email}
      roles={user.roles}
    >
      <SessionRefresher />
      {savedKey && savedMessages[savedKey] ? (
        <ToastOnMount message={savedMessages[savedKey]} />
      ) : null}

      <PageShell
        title="Profil"
        description="Informasi akun dan pengaturan keamanan Anda."
        width="max-w-3xl"
      >
        <section className="border-b border-zinc-200 pb-6">
          <h2 className="text-base font-semibold text-zinc-900">{user.name}</h2>
          <p className="mt-1 text-sm text-zinc-600">{user.email}</p>
          <p className="mt-1 text-xs text-zinc-500">
            Peran: {user.roles.join(", ") || "Belum ada peran"}
          </p>
        </section>

        <section className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200 py-6">
          <div className="flex items-start gap-3">
            <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-zinc-400" strokeWidth={1.75} />
            <div>
              <h2 className="text-base font-semibold text-zinc-900">Kata sandi</h2>
              <p className="mt-1 text-sm text-zinc-600">
                Ubah kata sandi secara berkala dan gunakan kata sandi yang kuat.
              </p>
            </div>
          </div>
          <Link
            href="/profile/kata-sandi"
            className="inline-flex h-8 items-center rounded-md border border-zinc-200 bg-white px-3 text-[13px] font-medium text-zinc-700 transition-colors hover:bg-zinc-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Ubah kata sandi
          </Link>
        </section>

        <section className="py-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-zinc-900">
                Autentikasi dua faktor (MFA)
              </h2>
              <p className="mt-1 text-sm text-zinc-600">
                Kode autentikator 6 digit untuk melindungi akun Anda.
              </p>
            </div>
            <StatusDot
              tone={mfa.enabled ? "active" : "inactive"}
              label={mfa.enabled ? "Aktif" : "Nonaktif"}
            />
          </div>

          <div className="mt-5 space-y-4">
            {mfa.required && !mfa.enabled ? (
              <p className="flex items-start gap-2 text-sm text-amber-700">
                <ShieldOff className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
                Peran Anda mewajibkan MFA. Aktifkan sekarang agar dapat masuk kembali setelah
                sesi berakhir.
              </p>
            ) : null}

            {mfa.enabled ? (
              <>
                <p className="flex items-start gap-2 text-sm text-zinc-600">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" strokeWidth={2} />
                  MFA aktif. Anda akan diminta kode autentikator saat masuk dan saat sesi
                  diperbarui.
                </p>
                <div className="border-t border-zinc-200 pt-4">
                  {mfa.required ? (
                    <p className="text-sm text-zinc-600">
                      MFA wajib untuk peran Anda dan tidak dapat dinonaktifkan. Hubungi
                      administrator jika peran Anda berubah.
                    </p>
                  ) : (
                    <>
                      <p className="mb-3 text-sm font-medium text-zinc-800">
                        Nonaktifkan MFA
                      </p>
                      <MfaDisableForm />
                    </>
                  )}
                </div>
              </>
            ) : (
              <form action={startMfaSetupForProfileAction}>
                <Button type="submit">Siapkan MFA</Button>
              </form>
            )}
          </div>
        </section>
      </PageShell>
    </AppShell>
  );
}

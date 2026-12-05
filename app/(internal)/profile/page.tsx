import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound, ShieldCheck, ShieldOff, UserRound } from "lucide-react";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { ToastOnMount } from "@/components/auth/toast-on-mount";
import { AppShell } from "@/components/layout/appshell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StatusDot } from "@/components/data/status-dot";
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

      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">
            Profil
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            Informasi akun dan pengaturan keamanan Anda.
          </p>
        </div>

        <Card className="p-6">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
              <UserRound className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-semibold text-zinc-900">{user.name}</p>
              <p className="text-sm text-zinc-600">{user.email}</p>
              <p className="mt-1 text-xs text-zinc-500">
                Peran: {user.roles.join(", ") || "Belum ada peran"}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-700">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-zinc-900">
                  Kata sandi
                </h3>
                <p className="mt-1 text-sm text-zinc-600">
                  Ubah kata sandi secara berkala dan gunakan kata sandi yang
                  kuat.
                </p>
              </div>
            </div>
            <Link
              href="/profile/kata-sandi"
              className="inline-flex items-center justify-center rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
            >
              Ubah kata sandi
            </Link>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-zinc-900">
                Autentikasi dua faktor (MFA)
              </h3>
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
              <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                <ShieldOff className="mt-0.5 h-4 w-4 shrink-0" />
                <p>
                  Peran Anda mewajibkan MFA. Aktifkan sekarang agar dapat masuk
                  kembali setelah sesi berakhir.
                </p>
              </div>
            ) : null}

            {mfa.enabled ? (
              <>
                <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>
                    MFA aktif. Anda akan diminta kode autentikator saat masuk
                    dan saat sesi diperbarui.
                  </p>
                </div>
                <div className="border-t border-zinc-100 pt-4">
                  {mfa.required ? (
                    <p className="text-sm text-zinc-600">
                      MFA wajib untuk peran Anda dan tidak dapat dinonaktifkan.
                      Hubungi administrator jika peran Anda berubah.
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
        </Card>
      </div>
    </AppShell>
  );
}

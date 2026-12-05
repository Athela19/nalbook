import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ShieldCheck } from "lucide-react";
import { LogoSystem } from "@/components/ui/logo";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { readMfaChallengeCookie } from "@/lib/auth/cookies";
import { getMfaChallengeState } from "@/lib/auth/mfa";
import { startMfaSetupAction } from "./actions";
import { MfaCodeForm } from "./verify-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Verifikasi MFA — nalbook",
  description: "Verifikasi dua faktor untuk melanjutkan masuk.",
};

export default async function VerifikasiMfaPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  await connection();

  const token = await readMfaChallengeCookie();
  const state = await getMfaChallengeState(token);

  if (!state) redirect("/masuk?expired=1");

  const { next } = await searchParams;
  const nextPath =
    typeof next === "string" && /^\/(dasbor|portal)(\/|$)/.test(next)
      ? next
      : undefined;

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-12">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <header className="mb-6 flex justify-center">
          <LogoSystem size="lg" className="h-auto" />
        </header>

        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-primary-soft text-primary">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-semibold text-zinc-900">
            Verifikasi dua faktor
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Masuk sebagai <span className="font-medium">{state.email}</span>
          </p>
        </div>

        {state.enabled ? (
          <MfaCodeForm next={nextPath} mode="verify" />
        ) : state.secret ? (
          <MfaCodeForm
            next={nextPath}
            mode="setup"
            secret={state.secret}
            otpauthUri={state.otpauthUri}
          />
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-zinc-600">
              Peran Anda mewajibkan MFA, tetapi perangkat autentikator belum
              terhubung. Siapkan MFA sekarang untuk melanjutkan masuk.
            </p>
            <form action={startMfaSetupAction}>
              <Button type="submit" className="w-full">
                Siapkan MFA
              </Button>
            </form>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-zinc-600">
          Bukan akun Anda?{" "}
          <Link
            href="/masuk"
            className="font-medium text-primary hover:underline"
          >
            Kembali ke halaman masuk
          </Link>
        </p>
      </Card>
    </main>
  );
}

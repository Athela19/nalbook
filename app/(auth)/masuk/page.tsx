import type { Metadata } from "next";
import { randomUUID } from "node:crypto";
import { LogoSystem } from "@/components/ui/logo";
import { ToastOnMount } from "@/components/auth/toast-on-mount";
import { Card } from "@/components/ui/card";
import { LoginForm } from "./login-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Masuk — nalbook",
  description: "Masuk ke platform internal nalbook.",
};

export default async function MasukPage({
  searchParams,
}: {
  searchParams: Promise<{
    next?: string | string[];
    reset?: string | string[];
    logout?: string | string[];
    expired?: string | string[];
  }>;
}) {
  const { next, reset, logout, expired } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;
  const resetSuccess = reset === "1";
  const logoutSuccess = logout === "1";
  const sessionExpired = expired === "1";

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-12">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <header className="mb-6 flex justify-center">
          <LogoSystem size="lg" className="h-auto" />
        </header>
        {resetSuccess ? (
          <ToastOnMount message="Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru." />
        ) : null}
        {logoutSuccess ? (
          <ToastOnMount message="Anda telah keluar. Sampai jumpa." />
        ) : null}
        {sessionExpired ? (
          <ToastOnMount
            message="Sesi Anda sudah berakhir. Silakan masuk kembali."
            tone="info"
          />
        ) : null}
        <LoginForm next={nextPath} idempotencyKey={randomUUID()} />
      </Card>
    </main>
  );
}

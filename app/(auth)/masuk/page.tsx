import type { Metadata } from "next";
import { BrandLockup } from "@/components/brand/brand-lockup";
import { LoginForm } from "./login-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Masuk — nalbook",
  description: "Masuk ke platform internal nalbook.",
};

export default async function MasukPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
        <header className="mb-6 flex justify-center">
          <BrandLockup size="lg" className="h-auto" />
        </header>
        <LoginForm next={nextPath} />
      </div>
    </main>
  );
}
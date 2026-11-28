import type { Metadata } from "next";
import { BrandLockup } from "@/components/brand/brand-lockup";
import { Card } from "@/components/ui/card";
import { ResetForm } from "./reset-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Lupa Kata Sandi — nalbook",
  description: "Atur ulang kata sandi akun nalbook dengan kode verifikasi email.",
};

export default function LupaKataSandiPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-12">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <header className="mb-6 flex justify-center">
          <BrandLockup size="lg" className="h-auto" />
        </header>
        <ResetForm />
      </Card>
    </main>
  );
}

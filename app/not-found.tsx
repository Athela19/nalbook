import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { LogoSystem } from "@/components/ui/logo";
import { WhatsAppLink } from "@/components/ui/whatsapp-link";

export const metadata: Metadata = {
  title: "Halaman tidak ditemukan — nalbook",
  description: "Halaman yang Anda cari tidak tersedia.",
};

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-zinc-50 px-4 py-12">
      {/* Dekorasi latar */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,theme(colors.blue.100/0.7),transparent)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,theme(colors.zinc.200/0.5)_1px,transparent_1px),linear-gradient(to_bottom,theme(colors.zinc.200/0.5)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]"
      />

      <div className="flex w-full max-w-lg flex-col items-center text-center">
        <LogoSystem size="lg" className="h-auto" />

        <div className="relative mt-12 flex w-fit items-center justify-center">
          <span
            aria-hidden
            className="select-none bg-gradient-to-b from-blue-600 to-blue-800 bg-clip-text text-8xl font-extrabold tracking-tighter text-transparent sm:text-9xl"
          >
            404
          </span>
          <span className="absolute -right-5 -top-2 flex h-11 w-11 items-center justify-center rounded-full bg-blue-50 text-blue-700 ring-4 ring-zinc-50">
            <FileQuestion aria-hidden className="h-5 w-5" />
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
          Halaman tidak ditemukan
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-zinc-600">
          Halaman yang Anda cari mungkin sudah dipindahkan atau tautannya salah.
          Periksa kembali alamat halaman, lalu coba lagi.
        </p>

        <Link
          href="/"
          className="mt-8 inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          <ArrowLeft aria-hidden className="h-4 w-4" />
          Kembali ke beranda
        </Link>

        <p className="mt-10 text-xs text-zinc-500">
          Masih butuh bantuan?{" "}
          <WhatsAppLink
            message="Halo Admin nalbook, saya tidak menemukan halaman yang saya cari."
            className="font-medium text-blue-700 hover:underline"
          >
            Hubungi admin via WhatsApp
          </WhatsAppLink>
        </p>
      </div>
    </main>
  );
}
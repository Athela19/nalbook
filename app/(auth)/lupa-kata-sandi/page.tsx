import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Lupa Kata Sandi — nalbook",
};

export default function LupaKataSandiPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 text-center shadow-sm sm:p-8">
        <h1 className="text-xl font-semibold text-zinc-900">Lupa kata sandi?</h1>
        <p className="mt-3 text-sm leading-6 text-zinc-600">
          Fitur reset kata sandi belum tersedia. Hubungi administrator kantor untuk
          mengatur ulang kata sandi akun Anda.
        </p>
        <Link
          href="/masuk"
          className="mt-6 inline-block rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
        >
          Kembali ke halaman masuk
        </Link>
      </div>
    </main>
  );
}

import { getCurrentUser } from "@/src/server/auth/session";
import LogoutButton from "@/src/components/auth/LogoutButton";
import SessionRefresher from "@/src/components/auth/SessionRefresher";

export const instant = false;

export default async function Home() {
  const user = await getCurrentUser();

  if (!user) {
    return <SessionRefresher />;
  }

  return (
    <main className="flex flex-1 flex-col px-6 py-10">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-[#0D1C2E]">Pajakin</h1>
            <p className="mt-1 text-sm text-zinc-500">
              Aplikasi penyusunan laporan keuangan &amp; pajak.
            </p>
          </div>
          <LogoutButton />
        </header>

        <section className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-sm text-zinc-500">Masuk sebagai</p>
          <p className="mt-1 font-medium">
            {user.name}{" "}
            <span className="font-normal text-zinc-500">({user.email})</span>
          </p>
          <p className="mt-1 text-sm text-zinc-500">
            Peran: <span className="font-medium text-zinc-700">{user.role}</span>
          </p>
        </section>

        <section className="rounded-xl border border-dashed border-zinc-300 p-5 text-sm text-zinc-500">
          Login aktif. Fitur kertas kerja (modul 01–12 di <code>docs/plans/</code>)
          menyusul sesuai roadmap.
        </section>
      </div>
    </main>
  );
}

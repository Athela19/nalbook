import { requireUser } from "@/src/server/auth/session";
import CoaList from "./CoaList";

export const instant = false;

export default async function CoaPage() {
  await requireUser();

  return (
    <main className="flex min-h-0 min-w-0 flex-1 flex-col gap-8 px-6 py-10">
      <CoaList />
    </main>
  );
}

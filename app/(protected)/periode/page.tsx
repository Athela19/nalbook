import { requireUser } from "@/src/server/auth/session";
import PeriodeList from "./PeriodeList";

export const instant = false;

export default async function PeriodePage() {
  await requireUser();

  return (
    <main className="flex min-h-0 min-w-0 flex-1 flex-col gap-8 px-6 py-10">
      <PeriodeList />
    </main>
  );
}

import { requireUser } from "@/src/server/auth/session";
import DevelopmentPlaceholder from "@/src/components/ui/DevelopmentPlaceholder";

export const instant = false;

export default async function LaporanPage() {
  await requireUser();
  return <DevelopmentPlaceholder title="Laporan Keuangan" />;
}

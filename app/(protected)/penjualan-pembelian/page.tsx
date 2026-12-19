import { requireUser } from "@/src/server/auth/session";
import DevelopmentPlaceholder from "@/src/components/ui/DevelopmentPlaceholder";

export const instant = false;

export default async function PenjualanPembelianPage() {
  await requireUser();
  return <DevelopmentPlaceholder title="Penjualan & Pembelian" />;
}

import { requireUser } from "@/src/server/auth/session";
import DevelopmentPlaceholder from "@/src/components/ui/DevelopmentPlaceholder";

export const instant = false;

export default async function BukuKasBankPage() {
  await requireUser();
  return <DevelopmentPlaceholder title="Buku Kas & Bank" />;
}

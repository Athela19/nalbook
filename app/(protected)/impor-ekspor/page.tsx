import { requireUser } from "@/src/server/auth/session";
import DevelopmentPlaceholder from "@/src/components/ui/DevelopmentPlaceholder";

export const instant = false;

export default async function ImporEksporPage() {
  await requireUser();
  return <DevelopmentPlaceholder title="Impor & Ekspor" />;
}

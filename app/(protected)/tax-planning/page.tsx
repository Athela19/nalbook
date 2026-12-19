import { requireUser } from "@/src/server/auth/session";
import DevelopmentPlaceholder from "@/src/components/ui/DevelopmentPlaceholder";

export const instant = false;

export default async function TaxPlanningPage() {
  await requireUser();
  return <DevelopmentPlaceholder title="Tax Planning" />;
}

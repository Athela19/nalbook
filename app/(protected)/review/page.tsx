import { requireUser } from "@/src/server/auth/session";
import DevelopmentPlaceholder from "@/src/components/ui/DevelopmentPlaceholder";

export const instant = false;

export default async function ReviewPage() {
  await requireUser();
  return <DevelopmentPlaceholder title="Review & Audit" />;
}

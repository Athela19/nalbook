import type { Metadata } from "next";
import { Briefcase } from "lucide-react";
import { FeaturePlaceholder } from "@/components/layout/feature-placeholder";

export const instant = false;

export const metadata: Metadata = {
  title: "Engagement — nalbook",
  description: "Pengelolaan engagement klien.",
};

export default function EngagementPage() {
  return (
    <FeaturePlaceholder
      currentPath="/engagement"
      title="Engagement"
      description="Fitur pengelolaan engagement sedang dalam proses pengembangan. Silakan kembali lagi nanti."
      icon={Briefcase}
    />
  );
}

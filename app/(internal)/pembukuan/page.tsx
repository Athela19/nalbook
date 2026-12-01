import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { FeaturePlaceholder } from "@/components/layout/feature-placeholder";

export const instant = false;

export const metadata: Metadata = {
  title: "Pembukuan — nalbook",
  description: "Pembukuan klien.",
};

export default function PembukuanPage() {
  return (
    <FeaturePlaceholder
      currentPath="/pembukuan"
      title="Pembukuan"
      description="Fitur pembukuan sedang dalam proses pengembangan. Silakan kembali lagi nanti."
      icon={BookOpen}
    />
  );
}

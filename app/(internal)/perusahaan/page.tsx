import type { Metadata } from "next";
import { Building2 } from "lucide-react";
import { FeaturePlaceholder } from "@/components/layout/feature-placeholder";

export const instant = false;

export const metadata: Metadata = {
  title: "Perusahaan — nalbook",
  description: "Pengelolaan perusahaan klien.",
};

export default function PerusahaanPage() {
  return (
    <FeaturePlaceholder
      currentPath="/perusahaan"
      title="Perusahaan"
      description="Fitur pengelolaan perusahaan sedang dalam proses pengembangan. Silakan kembali lagi nanti."
      icon={Building2}
    />
  );
}

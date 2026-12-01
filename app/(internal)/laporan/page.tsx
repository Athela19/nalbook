import type { Metadata } from "next";
import { BarChart3 } from "lucide-react";
import { FeaturePlaceholder } from "@/components/layout/feature-placeholder";

export const instant = false;

export const metadata: Metadata = {
  title: "Laporan — nalbook",
  description: "Laporan klien.",
};

export default function LaporanPage() {
  return (
    <FeaturePlaceholder
      currentPath="/laporan"
      title="Laporan"
      description="Fitur laporan sedang dalam proses pengembangan. Silakan kembali lagi nanti."
      icon={BarChart3}
    />
  );
}

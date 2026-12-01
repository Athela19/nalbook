import type { Metadata } from "next";
import { Receipt } from "lucide-react";
import { FeaturePlaceholder } from "@/components/layout/feature-placeholder";

export const instant = false;

export const metadata: Metadata = {
  title: "Pajak — nalbook",
  description: "Pengelolaan pajak klien.",
};

export default function PajakPage() {
  return (
    <FeaturePlaceholder
      currentPath="/pajak"
      title="Pajak"
      description="Fitur perpajakan sedang dalam proses pengembangan. Silakan kembali lagi nanti."
      icon={Receipt}
    />
  );
}

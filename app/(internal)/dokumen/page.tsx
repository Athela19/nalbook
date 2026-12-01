import type { Metadata } from "next";
import { FolderOpen } from "lucide-react";
import { FeaturePlaceholder } from "@/components/layout/feature-placeholder";

export const instant = false;

export const metadata: Metadata = {
  title: "Dokumen — nalbook",
  description: "Pengelolaan dokumen klien.",
};

export default function DokumenPage() {
  return (
    <FeaturePlaceholder
      currentPath="/dokumen"
      title="Dokumen"
      description="Fitur pengelolaan dokumen sedang dalam proses pengembangan. Silakan kembali lagi nanti."
      icon={FolderOpen}
    />
  );
}

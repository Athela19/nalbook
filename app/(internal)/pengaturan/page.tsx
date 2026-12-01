import type { Metadata } from "next";
import { Settings } from "lucide-react";
import { FeaturePlaceholder } from "@/components/layout/feature-placeholder";

export const instant = false;

export const metadata: Metadata = {
  title: "Pengaturan — nalbook",
  description: "Pengaturan aplikasi.",
};

export default function PengaturanPage() {
  return (
    <FeaturePlaceholder
      currentPath="/pengaturan"
      title="Pengaturan"
      description="Fitur pengaturan aplikasi sedang dalam proses pengembangan. Silakan kembali lagi nanti."
      icon={Settings}
    />
  );
}

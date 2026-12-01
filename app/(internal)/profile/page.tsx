import type { Metadata } from "next";
import { UserRound } from "lucide-react";
import { FeaturePlaceholder } from "@/components/layout/feature-placeholder";

export const instant = false;

export const metadata: Metadata = {
  title: "Profil — nalbook",
  description: "Profil pengguna.",
};

export default function ProfilePage() {
  return (
    <FeaturePlaceholder
      currentPath="/profile"
      title="Profil"
      description="Fitur pengelolaan profil sedang dalam proses pengembangan. Silakan kembali lagi nanti."
      icon={UserRound}
    />
  );
}

import type { ReactNode } from "react";
import { getCurrentUser } from "@/src/server/auth/session";
import AppSidebar from "@/src/components/ui/AppSidebar";
import SessionRefresher from "@/src/components/ui/SessionRefresher";

export const instant = false;

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    return <SessionRefresher needsRefresh />;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <AppSidebar user={user} />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {children}
      </div>
      <SessionRefresher needsRefresh={false} />
    </div>
  );
}

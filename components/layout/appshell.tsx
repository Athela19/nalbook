import { ReactNode } from "react";
import { Sidebar } from "./sidebar";
import { Navbar } from "./navbar";

interface AppShellProps {
  children: ReactNode;
  currentPath?: string;
  userName?: string;
  userEmail?: string;
  roles?: string[];
}

export function AppShell({
  children,
  currentPath = "",
  userName,
  userEmail,
  roles = [],
}: AppShellProps) {
  return (
    <div className="flex h-screen overflow-hidden bg-zinc-50">
      <Sidebar currentPath={currentPath} className="hidden w-64 md:flex shrink-0" />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Navbar userName={userName} userEmail={userEmail} roles={roles} />
        <main className="flex-1 overflow-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}

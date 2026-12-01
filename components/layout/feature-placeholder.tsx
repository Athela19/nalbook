import { Construction, type LucideIcon } from "lucide-react";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { AppShell } from "@/components/layout/appshell";
import { requireInternalUser } from "@/lib/auth/current";

export async function FeaturePlaceholder({
  currentPath,
  title,
  description,
  icon: Icon,
}: {
  currentPath: string;
  title: string;
  description: string;
  icon: LucideIcon;
}) {
  const user = await requireInternalUser();

  return (
    <AppShell
      currentPath={currentPath}
      userName={user.name}
      userEmail={user.email}
      roles={user.roles}
    >
      <SessionRefresher />
      <div className="flex h-full items-center justify-center px-6 py-16">
        <div className="w-full max-w-md rounded-md border border-zinc-200 bg-white px-6 py-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-primary-soft text-primary">
            <Icon className="h-6 w-6" strokeWidth={1.75} />
          </div>
          <h1 className="mt-4 text-lg font-semibold text-zinc-900">{title}</h1>
          <p className="mt-1 text-sm leading-6 text-zinc-600">{description}</p>
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-primary-soft px-2.5 py-1 text-xs font-medium text-primary">
            <Construction className="h-3.5 w-3.5" strokeWidth={2} />
            Dalam pengembangan
          </p>
        </div>
      </div>
    </AppShell>
  );
}

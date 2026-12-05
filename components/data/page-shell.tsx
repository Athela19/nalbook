import type { ReactNode } from "react";
import { DataPageHeader } from "./page-header";

export function PageShell({
  title,
  description,
  back,
  width = "max-w-2xl",
  children,
}: {
  title: string;
  description?: string;
  back?: { href: string; label: string };
  width?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex h-full flex-col bg-white text-zinc-900">
      <DataPageHeader title={title} description={description} back={back} />
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <div className={width}>{children}</div>
      </div>
    </div>
  );
}

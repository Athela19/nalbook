import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

export function DataToolbar({
  search,
  filters,
  hasFilters = false,
  onReset,
  actions,
}: {
  search: ReactNode;
  filters?: ReactNode;
  hasFilters?: boolean;
  onReset?: () => void;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-zinc-200 px-6 py-2.5">
      {search}
      {filters}
      {hasFilters && onReset ? (
        <Button variant="ghost" size="xs" onClick={onReset}>
          Reset filter
        </Button>
      ) : null}
      {actions ? <div className="ml-auto flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}

import type { ReactNode } from "react";
import { FiChevronDown, FiChevronUp } from "react-icons/fi";

export const gridRowClass = "border-t border-dotted border-zinc-300";
export const gridCellClass = "px-4 py-3 align-middle";

export interface DataGridColumn {
  label: string;
  sortKey?: string;
}

interface DataGridProps {
  title?: string;
  columns: DataGridColumn[];
  sort?: { key: string; dir: "asc" | "desc" } | null;
  onSort?: (key: string) => void;
  footer?: ReactNode;
  bodyHeightClass?: string;
  wide?: boolean;
  children: ReactNode;
}

export default function DataGrid({
  title,
  columns,
  sort,
  onSort,
  footer,
  bodyHeightClass = "h-[484px]",
  wide = false,
  children,
}: DataGridProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden border border-zinc-200 bg-inverse">
      {title ? (
        <div className="shrink-0 border-b border-zinc-200 bg-zinc-100 px-4 py-2 font-semibold text-primary">
          {title}
        </div>
      ) : null}
      <div className={`${bodyHeightClass} shrink-0 overflow-auto`}>
        <table className={`${wide ? "w-max min-w-full" : "w-full"} text-left text-sm`}>
          <thead className="sticky top-0 z-10 bg-zinc-100 text-zinc-600 shadow-sm">
            <tr>
              {columns.map((column) => {
                const sortIcon = !column.sortKey ? null : sort?.key ===
                    column.sortKey ? (
                  sort.dir === "asc" ? (
                    <FiChevronUp size={14} className="text-zinc-900" />
                  ) : (
                    <FiChevronDown size={14} className="text-zinc-900" />
                  )
                ) : (
                  <span className="text-[10px] leading-none text-zinc-400">
                    ↕
                  </span>
                );
                return (
                  <th key={column.label} className="px-4 py-3 font-medium">
                    {column.sortKey && onSort ? (
                      <button
                        type="button"
                        onClick={() => onSort(column.sortKey as string)}
                        className="flex cursor-pointer items-center gap-1 hover:text-primary"
                      >
                        {column.label}
                        {sortIcon}
                      </button>
                    ) : (
                      <span className="flex items-center gap-1">
                        {column.label}
                        {sortIcon}
                      </span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
      {footer ? (
        <div className="mt-auto border-t border-zinc-200 px-4 py-3">{footer}</div>
      ) : null}
    </div>
  );
}

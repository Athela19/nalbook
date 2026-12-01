"use client";

import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { EmptyState } from "./empty-state";
import type { TableDensity } from "./types";
import { FOCUS } from "@/components/ui/styles";

const HIDE_BELOW = {
  sm: "hidden sm:table-cell",
  md: "hidden md:table-cell",
  lg: "hidden lg:table-cell",
  xl: "hidden xl:table-cell",
} as const;

export type DataTableColumn<Row> = {
  key: string;
  header: string;
  sortKey?: string;
  align?: "left" | "right";
  hideBelow?: keyof typeof HIDE_BELOW;
  headerClassName?: string;
  cellClassName?: string;
  render: (row: Row) => ReactNode;
};

export function DataTable<Row extends { id: string }>({
  rows,
  columns,
  loading = false,
  loadingRows = 8,
  density = "compact",
  sort,
  dir = "asc",
  onSort,
  onRowClick,
  selectedRowId,
  isRowBusy,
  renderRowActions,
  emptyState,
  ariaLabel,
  minWidth = 920,
  stickyFirstColumn = true,
}: {
  rows: Row[];
  columns: DataTableColumn<Row>[];
  loading?: boolean;
  loadingRows?: number;
  density?: TableDensity;
  sort?: string;
  dir?: "asc" | "desc";
  onSort?: (sortKey: string) => void;
  onRowClick?: (row: Row) => void;
  selectedRowId?: string | null;
  isRowBusy?: (row: Row) => boolean;
  renderRowActions?: (row: Row) => ReactNode;
  emptyState?: ReactNode;
  ariaLabel?: string;
  minWidth?: number;
  stickyFirstColumn?: boolean;
}) {
  const rowHeight = density === "comfortable" ? "h-12" : "h-10";
  const columnCount = columns.length + (renderRowActions ? 1 : 0);
  const hasActions = Boolean(renderRowActions);

  return (
    <div className="relative min-h-0 flex-1 overflow-auto" aria-busy={loading}>
      <table
        aria-label={ariaLabel}
        style={{ minWidth }}
        className="w-full border-separate border-spacing-0 text-[13px]"
      >
        <thead>
          <tr>
            {columns.map((column, index) => {
              const active = Boolean(column.sortKey && column.sortKey === sort);
              const ariaSort: "ascending" | "descending" | "none" = active
                ? dir === "asc"
                  ? "ascending"
                  : "descending"
                : "none";
              const Icon = active ? (dir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
              const alignClass = column.align === "right" ? "text-right" : "text-left";
              const hideClass = column.hideBelow ? HIDE_BELOW[column.hideBelow] : "";
              const first = index === 0;

              return (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={ariaSort}
                  className={`sticky top-0 z-20 border-b border-zinc-200 bg-white py-2 text-xs font-medium text-zinc-500 ${
                    first
                      ? stickyFirstColumn
                        ? "left-0 z-30 pl-6 pr-4"
                        : "pl-6 pr-4"
                      : "px-4"
                  } ${alignClass} ${hideClass} ${column.headerClassName ?? ""}`.trim()}
                >
                  {column.sortKey && onSort ? (
                    <button
                      type="button"
                      onClick={() => onSort(column.sortKey as string)}
                      className={`group inline-flex items-center gap-1 rounded text-xs font-medium transition-colors hover:text-zinc-900 ${FOCUS} ${
                        active ? "text-zinc-900" : "text-zinc-500"
                      }`}
                    >
                      {column.header}
                      <Icon
                        aria-hidden
                        className={`h-3 w-3 shrink-0 ${
                          active
                            ? "text-zinc-900"
                            : "text-zinc-400 opacity-0 group-hover:opacity-100"
                        }`}
                        strokeWidth={2}
                      />
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}

            {hasActions ? (
              <th
                scope="col"
                aria-label="Aksi baris"
                className="sticky right-0 top-0 z-30 w-24 border-b border-zinc-200 bg-white py-2 pl-2 pr-6"
              />
            ) : null}
          </tr>
        </thead>

        <tbody>
          {loading ? (
            Array.from({ length: loadingRows }, (_, rowIndex) => (
              <tr key={rowIndex}>
                {columns.map((column, index) => {
                  const first = index === 0;
                  const hideClass = column.hideBelow ? HIDE_BELOW[column.hideBelow] : "";

                  return (
                    <td
                      key={column.key}
                      className={`border-b border-zinc-200 ${rowHeight} ${
                        first
                          ? stickyFirstColumn
                            ? "sticky left-0 z-10 bg-white pl-6 pr-4"
                            : "pl-6 pr-4"
                          : "px-4"
                      } ${hideClass} ${column.cellClassName ?? ""}`.trim()}
                    >
                      <span className="block h-3 w-full max-w-24 animate-pulse rounded bg-zinc-100" />
                    </td>
                  );
                })}
                {hasActions ? (
                  <td
                    className={`sticky right-0 z-10 border-b border-zinc-200 bg-white pl-2 pr-6 ${rowHeight}`}
                  />
                ) : null}
              </tr>
            ))
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={columnCount}>
                {emptyState ?? <EmptyState title="Tidak ada data." />}
              </td>
            </tr>
          ) : (
            rows.map((row) => {
              const selected = row.id === selectedRowId;
              const busy = isRowBusy ? isRowBusy(row) : false;
              const rowBackground = selected
                ? "bg-primary-soft"
                : "bg-white hover:bg-zinc-50";
              const cellBackground = selected
                ? "bg-primary-soft"
                : "bg-white group-hover:bg-zinc-50";

              return (
                <tr
                  key={row.id}
                  tabIndex={onRowClick ? 0 : undefined}
                  aria-selected={selectedRowId !== undefined ? selected : undefined}
                  aria-busy={busy}
                  onClick={onRowClick ? () => !busy && onRowClick(row) : undefined}
                  onKeyDown={
                    onRowClick
                      ? (event) => {
                          if (event.key === "Enter" && !busy) {
                            event.preventDefault();
                            onRowClick(row);
                          }
                        }
                      : undefined
                  }
                  className={`group ${onRowClick ? "cursor-pointer" : ""} focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary ${rowBackground} ${
                    busy ? "opacity-60" : ""
                  }`.trim()}
                >
                  {columns.map((column, index) => {
                    const first = index === 0;
                    const alignClass = column.align === "right" ? "text-right" : "text-left";
                    const hideClass = column.hideBelow ? HIDE_BELOW[column.hideBelow] : "";

                    return (
                      <td
                        key={column.key}
                        className={`border-b border-zinc-200 ${rowHeight} ${
                          first
                            ? stickyFirstColumn
                              ? `sticky left-0 z-10 pl-6 pr-4 ${cellBackground}`
                              : "pl-6 pr-4"
                            : "px-4"
                        } ${alignClass} ${hideClass} ${column.cellClassName ?? ""}`.trim()}
                      >
                        {first && selected ? (
                          <span
                            aria-hidden
                            className="absolute inset-y-0 left-0 w-0.5 bg-primary"
                          />
                        ) : null}
                        {column.render(row)}
                      </td>
                    );
                  })}

                  {renderRowActions ? (
                    <td
                      onClick={(event) => event.stopPropagation()}
                      className={`sticky right-0 z-10 border-b border-zinc-200 ${rowHeight} pl-2 pr-6 ${cellBackground}`}
                    >
                      {renderRowActions(row)}
                    </td>
                  ) : null}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

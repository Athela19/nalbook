"use client";

import { ColumnSettings } from "@/components/data/column-settings";
import { DataToolbar } from "@/components/data/data-toolbar";
import { DensityToggle } from "@/components/data/density-toggle";
import { FilterPopover } from "@/components/data/filter-popover";
import type { FilterOption } from "@/components/data/filter-popover";
import { SearchField } from "@/components/ui/search-field";
import {
  CLIENT_COLUMNS,
  type ClientColumnKey,
  type ClientDensity,
  type ClientQuery,
  type ClientStatusFilter,
  type ClientTypeFilter,
} from "./client-params";

const TYPE_OPTIONS: FilterOption[] = [
  { value: "corporate", label: "Badan usaha" },
  { value: "individual", label: "Individu" },
];

const STATUS_OPTIONS: FilterOption[] = [
  { value: "active", label: "Aktif" },
  { value: "archived", label: "Diarsipkan" },
];

const COLUMN_SETTINGS = CLIENT_COLUMNS.filter((column) => column.optional).map((column) => ({
  key: column.key,
  label: column.label,
}));

export function ClientToolbar({
  query,
  hasFilters,
  onSearch,
  onTypeChange,
  onStatusChange,
  onReset,
  onDensityChange,
  onHiddenChange,
  searchKey,
}: {
  query: ClientQuery;
  hasFilters: boolean;
  onSearch: (value: string) => void;
  onTypeChange: (value: ClientTypeFilter) => void;
  onStatusChange: (value: ClientStatusFilter) => void;
  onReset: () => void;
  onDensityChange: (value: ClientDensity) => void;
  onHiddenChange: (hidden: ClientColumnKey[]) => void;
  searchKey: number;
}) {
  return (
    <DataToolbar
      search={
        <SearchField
          key={searchKey}
          initialValue={query.q}
          onCommit={onSearch}
          placeholder="Cari nama, kode, NPWP, atau NIK"
          ariaLabel="Cari klien berdasarkan nama, kode, NPWP, atau NIK"
        />
      }
      filters={
        <>
          <FilterPopover
            label="Jenis"
            options={TYPE_OPTIONS}
            selected={query.type ? [query.type] : []}
            onChange={(values) =>
              onTypeChange((values[values.length - 1] ?? "") as ClientTypeFilter)
            }
          />
          <FilterPopover
            label="Status"
            options={STATUS_OPTIONS}
            selected={query.status === "all" ? [] : [query.status]}
            onChange={(values) =>
              onStatusChange(
                values.length === 0 ? "all" : (values[values.length - 1] as ClientStatusFilter),
              )
            }
          />
        </>
      }
      hasFilters={hasFilters}
      onReset={onReset}
      actions={
        <>
          <ColumnSettings
            columns={COLUMN_SETTINGS}
            hidden={query.hidden}
            onChange={(hidden) => onHiddenChange(hidden as ClientColumnKey[])}
          />
          <DensityToggle value={query.density} onChange={onDensityChange} />
        </>
      }
    />
  );
}

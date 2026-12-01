"use client";

import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { IconButton } from "@/components/ui/icon-button";
import { DataTable } from "@/components/data/data-table";
import type { DataTableColumn } from "@/components/data/data-table";
import { EmptyState } from "@/components/data/empty-state";
import { RowActions } from "@/components/data/row-actions";
import { StatusDot } from "@/components/data/status-dot";
import type { ClientRecord } from "./client-form";
import {
  CLIENT_COLUMNS,
  type ClientColumn,
  type ClientColumnKey,
  type ClientDensity,
  type ClientSortKey,
} from "./client-params";

const TYPE_LABEL: Record<string, string> = {
  individual: "Individu",
  corporate: "Badan usaha",
};

function renderCell(client: ClientRecord, key: ClientColumn["key"]) {
  switch (key) {
    case "client_code":
      return (
        <span className="inline-flex items-center gap-1">
          <span className="font-mono text-xs text-zinc-700">{client.client_code}</span>
          <CopyButton
            value={client.client_code}
            label={`Salin kode ${client.client_code}`}
            revealOnHover
          />
        </span>
      );
    case "name":
      return (
        <span className="block max-w-[320px] truncate text-zinc-900" title={client.name}>
          {client.name}
        </span>
      );
    case "client_type":
      return (
        <span className="whitespace-nowrap text-zinc-700">
          {TYPE_LABEL[client.client_type] ?? client.client_type}
        </span>
      );
    case "npwp":
      return (
        <span className="whitespace-nowrap font-mono text-xs text-zinc-600">
          {client.npwp || "—"}
        </span>
      );
    case "consultant":
      return client.assigned_consultant ? (
        <span className="whitespace-nowrap text-zinc-700">{client.assigned_consultant.name}</span>
      ) : (
        <span className="whitespace-nowrap text-zinc-500">Belum ditugaskan</span>
      );
    case "status":
      return (
        <StatusDot
          tone={client.status === "active" ? "active" : "inactive"}
          label={client.status === "active" ? "Aktif" : "Diarsipkan"}
        />
      );
  }
}

export function ClientTable({
  rows,
  hidden,
  sort,
  dir,
  density,
  loading,
  busyId,
  selectedId,
  canWrite,
  hasFilters,
  onSort,
  onOpen,
  onEdit,
  onArchive,
  onResetFilters,
}: {
  rows: ClientRecord[];
  hidden: ClientColumnKey[];
  sort: ClientSortKey;
  dir: "asc" | "desc";
  density: ClientDensity;
  loading: boolean;
  busyId: string | null;
  selectedId: string | null;
  canWrite: boolean;
  hasFilters: boolean;
  onSort: (key: ClientSortKey) => void;
  onOpen: (client: ClientRecord) => void;
  onEdit: (client: ClientRecord) => void;
  onArchive: (client: ClientRecord) => void;
  onResetFilters: () => void;
}) {
  const columns: DataTableColumn<ClientRecord>[] = CLIENT_COLUMNS.filter(
    (column) => !column.optional || !hidden.includes(column.key as ClientColumnKey),
  ).map((column) => ({
    key: column.key,
    header: column.label,
    sortKey: column.sortable,
    hideBelow: column.hideBelow,
    render: (client) => renderCell(client, column.key),
  }));

  return (
    <DataTable
      rows={rows}
      columns={columns}
      loading={loading}
      density={density}
      sort={sort}
      dir={dir}
      onSort={(key) => onSort(key as ClientSortKey)}
      onRowClick={onOpen}
      selectedRowId={selectedId}
      isRowBusy={(client) => client.id === busyId}
      ariaLabel="Daftar klien"
      emptyState={
        <EmptyState
          title="Tidak ada klien yang cocok."
          description={
            hasFilters
              ? "Ubah kata kunci atau hapus filter yang aktif."
              : "Belum ada klien. Tambahkan klien pertama."
          }
          action={
            hasFilters ? (
              <Button variant="secondary" size="xs" onClick={onResetFilters}>
                Reset filter
              </Button>
            ) : undefined
          }
        />
      }
      renderRowActions={(client) => (
        <div className="flex items-center justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 max-md:opacity-100">
          {canWrite ? (
            <IconButton
              icon={Pencil}
              label={`Ubah ${client.name}`}
              title="Ubah"
              variant="ghost"
              size="sm"
              onClick={() => onEdit(client)}
            />
          ) : null}
          <RowActions
            label={`Aksi lain untuk ${client.name}`}
            actions={[
              { label: "Lihat", onSelect: () => onOpen(client) },
              { label: "Ubah", onSelect: () => onEdit(client), hidden: !canWrite },
              {
                label: "Arsipkan",
                onSelect: () => onArchive(client),
                danger: true,
                hidden: !canWrite || client.status !== "active",
              },
            ]}
          />
        </div>
      )}
    />
  );
}

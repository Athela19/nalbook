"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { SearchField } from "@/components/ui/search-field";
import { ColumnSettings } from "@/components/data/column-settings";
import { DataPagination } from "@/components/data/data-pagination";
import { DataTable } from "@/components/data/data-table";
import type { DataTableColumn } from "@/components/data/data-table";
import { DataToolbar } from "@/components/data/data-toolbar";
import { DensityToggle } from "@/components/data/density-toggle";
import { EmptyState } from "@/components/data/empty-state";
import { FilterPopover } from "@/components/data/filter-popover";
import type { FilterOption } from "@/components/data/filter-popover";
import { KpiStrip } from "@/components/data/kpi-strip";
import { DataPageHeader } from "@/components/data/page-header";
import { StatusDot } from "@/components/data/status-dot";
import {
  ROLE_PAGE_SIZE_OPTIONS,
  hasRoleFilters,
  parseRoleQuery,
  roleQueryToSearch,
  type RoleColumnKey,
  type RoleQuery,
  type RoleSortKey,
  type RoleUsageFilter,
} from "./role-params";

type RoleRecord = {
  id: string;
  code: string;
  name: string;
  permissions: string[];
  userCount: number;
};

type RoleKpiId = "all" | "used" | "unused" | "no_permissions";

const USAGE_OPTIONS: FilterOption[] = [
  { value: "used", label: "Dipakai" },
  { value: "unused", label: "Belum dipakai" },
  { value: "no_permissions", label: "Tanpa izin" },
];

const OPTIONAL_COLUMNS = [
  { key: "code" as const, label: "Kode" },
  { key: "permissions" as const, label: "Izin" },
  { key: "users" as const, label: "Pengguna" },
];

const COLLATOR = new Intl.Collator("id-ID", { sensitivity: "base" });

function activeKpiOf(query: RoleQuery): RoleKpiId | null {
  if (query.q) return null;
  return query.usage;
}

function sortValue(role: RoleRecord, key: RoleSortKey): string | number {
  if (key === "permissions") return role.permissions.length;
  if (key === "users") return role.userCount;
  return role[key];
}

export function RoleManager({
  initialRoles,
  initialQuery,
}: {
  initialRoles: RoleRecord[];
  initialQuery: RoleQuery;
}) {
  const router = useRouter();
  const roles = initialRoles;
  const [query, setQuery] = useState(initialQuery);
  const [searchKey, setSearchKey] = useState(0);
  const [isRefreshing, startRefresh] = useTransition();

  useEffect(() => {
    function onPopState() {
      setQuery(parseRoleQuery(new URLSearchParams(window.location.search)));
      setSearchKey((value) => value + 1);
    }

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  function syncUrl(next: RoleQuery) {
    const search = roleQueryToSearch(next);
    const url = search
      ? `${window.location.pathname}?${search}`
      : window.location.pathname;
    window.history.replaceState(null, "", url);
  }

  function apply(next: RoleQuery) {
    setQuery(next);
    syncUrl(next);
  }

  function applyDisplay(next: RoleQuery) {
    setQuery(next);
    syncUrl(next);
  }

  const filtered = useMemo(() => {
    const term = query.q.toLocaleLowerCase("id-ID");
    const rows = roles.filter((role) => {
      if (query.usage === "used" && role.userCount === 0) return false;
      if (query.usage === "unused" && role.userCount > 0) return false;
      if (query.usage === "no_permissions" && role.permissions.length > 0) return false;
      if (!term) return true;
      return [role.name, role.code].some((value) =>
        value.toLocaleLowerCase("id-ID").includes(term),
      );
    });

    return rows.sort((a, b) => {
      const left = sortValue(a, query.sort);
      const right = sortValue(b, query.sort);
      const result =
        typeof left === "number" && typeof right === "number"
          ? left - right
          : COLLATOR.compare(String(left), String(right));
      return query.dir === "asc" ? result : -result;
    });
  }, [query.dir, query.q, query.sort, query.usage, roles]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / query.pageSize));
  const page = Math.min(query.page, totalPages);
  const rows = filtered.slice((page - 1) * query.pageSize, page * query.pageSize);
  const hasFilters = hasRoleFilters(query);
  const activeKpi = activeKpiOf(query);
  const summary = {
    all: roles.length,
    used: roles.filter((role) => role.userCount > 0).length,
    unused: roles.filter((role) => role.userCount === 0).length,
    noPermissions: roles.filter((role) => role.permissions.length === 0).length,
  };

  function setUsage(usage: RoleUsageFilter) {
    setSearchKey((value) => value + 1);
    apply({ ...query, q: "", usage, page: 1 });
  }

  function resetFilters() {
    setSearchKey((value) => value + 1);
    apply({ ...query, q: "", usage: "all", page: 1 });
  }

  const columns: DataTableColumn<RoleRecord>[] = [
    {
      key: "name",
      header: "Nama peran",
      sortKey: "name",
      render: (role) => (
        <span className="font-medium text-zinc-900" title={role.name}>
          {role.name}
        </span>
      ),
    },
  ];

  if (!query.hidden.includes("code")) {
    columns.push({
      key: "code",
      header: "Kode",
      sortKey: "code",
      hideBelow: "md",
      render: (role) => (
        <code className="whitespace-nowrap font-mono text-xs text-zinc-600">{role.code}</code>
      ),
    });
  }

  if (!query.hidden.includes("permissions")) {
    columns.push({
      key: "permissions",
      header: "Izin",
      sortKey: "permissions",
      hideBelow: "lg",
      render: (role) =>
        role.permissions.length === 0 ? (
          <span className="whitespace-nowrap text-amber-700">Tanpa izin</span>
        ) : (
          <span className="whitespace-nowrap text-zinc-600 tabular-nums">
            {role.permissions.length} izin
          </span>
        ),
    });
  }

  if (!query.hidden.includes("users")) {
    columns.push({
      key: "users",
      header: "Pengguna",
      sortKey: "users",
      hideBelow: "md",
      align: "right",
      render: (role) => (
        <span className="whitespace-nowrap text-zinc-600 tabular-nums">
          {role.userCount}
        </span>
      ),
    });
  }

  columns.push({
    key: "usage",
    header: "Pemakaian",
    render: (role) => (
      <StatusDot
        tone={role.userCount > 0 ? "active" : "inactive"}
        label={role.userCount > 0 ? "Dipakai" : "Belum dipakai"}
      />
    ),
  });

  return (
    <div className="flex h-full flex-col bg-white text-zinc-900">
      <DataPageHeader
        title="Peran & Izin"
        description="Setiap pengguna memiliki satu peran. Atur izin yang melekat pada setiap peran."
        refreshing={isRefreshing}
        refreshLabel="Muat ulang daftar peran"
        onRefresh={() => startRefresh(() => router.refresh())}
        primaryAction={{
          label: "Tambah peran",
          icon: Plus,
          onClick: () => router.push("/pengaturan/peran/baru"),
        }}
      />

      <KpiStrip
        ariaLabel="Ringkasan peran"
        activeId={activeKpi}
        onSelect={(id) => setUsage(id)}
        items={[
          { id: "all", label: "Total peran", value: summary.all },
          { id: "used", label: "Peran dipakai", value: summary.used },
          { id: "unused", label: "Belum dipakai", value: summary.unused },
          { id: "no_permissions", label: "Tanpa izin", value: summary.noPermissions },
        ]}
      />

      <DataToolbar
        search={
          <SearchField
            key={searchKey}
            initialValue={query.q}
            onCommit={(value) => apply({ ...query, q: value, page: 1 })}
            placeholder="Cari nama atau kode peran"
            ariaLabel="Cari peran berdasarkan nama atau kode"
          />
        }
        filters={
          <FilterPopover
            label="Pemakaian"
            options={USAGE_OPTIONS}
            selected={query.usage === "all" ? [] : [query.usage]}
            onChange={(values) =>
              apply({
                ...query,
                usage: (values[values.length - 1] ?? "all") as RoleUsageFilter,
                page: 1,
              })
            }
          />
        }
        hasFilters={hasFilters}
        onReset={resetFilters}
        actions={
          <>
            <ColumnSettings
              columns={OPTIONAL_COLUMNS}
              hidden={query.hidden}
              onChange={(hidden) => applyDisplay({ ...query, hidden: hidden as RoleColumnKey[] })}
            />
            <DensityToggle
              value={query.density}
              onChange={(density) => applyDisplay({ ...query, density })}
            />
          </>
        }
      />

      <DataTable
        rows={rows}
        columns={columns}
        density={query.density}
        sort={query.sort}
        dir={query.dir}
        onSort={(key) => apply({ ...query, sort: key as RoleSortKey, dir: query.sort === key && query.dir === "asc" ? "desc" : "asc", page: 1 })}
        onRowClick={(role) => router.push(`/pengaturan/peran/${role.id}`)}
        ariaLabel="Daftar peran"
        minWidth={760}
        emptyState={
          <EmptyState
            title="Tidak ada peran yang cocok."
            description={
              hasFilters
                ? "Ubah kata kunci atau hapus filter yang aktif."
                : "Belum ada peran. Tambahkan peran pertama."
            }
            action={
              hasFilters ? (
                <Button variant="secondary" size="xs" onClick={resetFilters}>
                  Reset filter
                </Button>
              ) : (
                <Button size="xs" onClick={() => router.push("/pengaturan/peran/baru")}>
                  Tambah peran
                </Button>
              )
            }
          />
        }
        renderRowActions={(role) => (
          <div className="flex items-center justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 max-md:opacity-100">
            <IconButton
              icon={Pencil}
              label={`Ubah ${role.name}`}
              title="Ubah"
              variant="ghost"
              size="sm"
              onClick={() => router.push(`/pengaturan/peran/${role.id}`)}
            />
          </div>
        )}
      />

      <DataPagination
        page={page}
        pageSize={query.pageSize}
        total={filtered.length}
        pageSizeOptions={ROLE_PAGE_SIZE_OPTIONS}
        onPageChange={(nextPage) => apply({ ...query, page: nextPage })}
        onPageSizeChange={(pageSize) => apply({ ...query, pageSize, page: 1 })}
      />
    </div>
  );
}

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
import type { StatusTone } from "@/components/data/status-dot";
import {
  USER_PAGE_SIZE_OPTIONS,
  hasUserFilters,
  parseUserQuery,
  userQueryToSearch,
  type UserColumnKey,
  type UserQuery,
  type UserSortKey,
  type UserStatusFilter,
} from "./user-params";
import { UserStatusToggle } from "./user-status-toggle";

type UserRecord = {
  id: string;
  name: string;
  email: string;
  status: "active" | "inactive" | "locked";
  roleName: string | null;
  lastLoginAt: Date | string | null;
};

type UserKpiId = "all" | "active" | "inactive" | "locked";

const STATUS_OPTIONS: FilterOption[] = [
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
  { value: "locked", label: "Terkunci" },
];

const OPTIONAL_COLUMNS = [
  { key: "role" as const, label: "Peran" },
  { key: "lastLogin" as const, label: "Terakhir masuk" },
];

const STATUS_META: Record<
  UserRecord["status"],
  { label: string; tone: StatusTone }
> = {
  active: { label: "Aktif", tone: "active" },
  inactive: { label: "Nonaktif", tone: "inactive" },
  locked: { label: "Terkunci", tone: "warning" },
};

const COLLATOR = new Intl.Collator("id-ID", { sensitivity: "base" });

function formatLastLogin(value: Date | string | null) {
  if (!value) return "Belum pernah";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function activeKpiOf(query: UserQuery): UserKpiId | null {
  if (query.q) return null;
  return query.status;
}

function sortValue(user: UserRecord, key: UserSortKey): string | number {
  if (key === "lastLogin") return user.lastLoginAt ? new Date(user.lastLoginAt).getTime() : 0;
  if (key === "role") return user.roleName ?? "";
  return user[key];
}

export function UserManager({
  initialUsers,
  initialQuery,
}: {
  initialUsers: UserRecord[];
  initialQuery: UserQuery;
}) {
  const router = useRouter();
  const users = initialUsers;
  const [query, setQuery] = useState(initialQuery);
  const [searchKey, setSearchKey] = useState(0);
  const [isRefreshing, startRefresh] = useTransition();

  useEffect(() => {
    function onPopState() {
      setQuery(parseUserQuery(new URLSearchParams(window.location.search)));
      setSearchKey((value) => value + 1);
    }

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  function syncUrl(next: UserQuery) {
    const search = userQueryToSearch(next);
    const url = search
      ? `${window.location.pathname}?${search}`
      : window.location.pathname;
    window.history.replaceState(null, "", url);
  }

  function apply(next: UserQuery) {
    setQuery(next);
    syncUrl(next);
  }

  function applyDisplay(next: UserQuery) {
    setQuery(next);
    syncUrl(next);
  }

  const filtered = useMemo(() => {
    const term = query.q.toLocaleLowerCase("id-ID");
    const rows = users.filter((user) => {
      if (query.status !== "all" && user.status !== query.status) return false;
      if (!term) return true;
      return [user.name, user.email, user.roleName ?? ""].some((value) =>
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
  }, [query.dir, query.q, query.sort, query.status, users]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / query.pageSize));
  const page = Math.min(query.page, totalPages);
  const rows = filtered.slice((page - 1) * query.pageSize, page * query.pageSize);
  const hasFilters = hasUserFilters(query);
  const activeKpi = activeKpiOf(query);
  const summary = {
    all: users.length,
    active: users.filter((user) => user.status === "active").length,
    inactive: users.filter((user) => user.status === "inactive").length,
    locked: users.filter((user) => user.status === "locked").length,
  };

  function setStatus(status: UserStatusFilter) {
    setSearchKey((value) => value + 1);
    apply({ ...query, q: "", status, page: 1 });
  }

  function resetFilters() {
    setSearchKey((value) => value + 1);
    apply({ ...query, q: "", status: "all", page: 1 });
  }

  const columns: DataTableColumn<UserRecord>[] = [
    {
      key: "name",
      header: "Nama",
      sortKey: "name",
      render: (user) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-zinc-900" title={user.name}>
            {user.name}
          </p>
          <p className="truncate text-xs text-zinc-500" title={user.email}>
            {user.email}
          </p>
        </div>
      ),
    },
  ];

  if (!query.hidden.includes("role")) {
    columns.push({
      key: "role",
      header: "Peran",
      sortKey: "role",
      hideBelow: "md",
      render: (user) => (
        <span className="whitespace-nowrap text-zinc-600">
          {user.roleName ?? "Belum ada peran"}
        </span>
      ),
    });
  }

  columns.push({
    key: "status",
    header: "Status",
    sortKey: "status",
    render: (user) => (
      <StatusDot tone={STATUS_META[user.status].tone} label={STATUS_META[user.status].label} />
    ),
  });

  if (!query.hidden.includes("lastLogin")) {
    columns.push({
      key: "lastLogin",
      header: "Terakhir masuk",
      sortKey: "lastLogin",
      hideBelow: "lg",
      render: (user) => (
        <span className="whitespace-nowrap text-zinc-600">
          {formatLastLogin(user.lastLoginAt)}
        </span>
      ),
    });
  }

  return (
    <div className="flex h-full flex-col bg-white text-zinc-900">
      <DataPageHeader
        title="Pengguna"
        description="Kelola akun staf internal, peran, dan status akses."
        refreshing={isRefreshing}
        refreshLabel="Muat ulang daftar pengguna"
        onRefresh={() => startRefresh(() => router.refresh())}
        primaryAction={{
          label: "Tambah pengguna",
          icon: Plus,
          onClick: () => router.push("/pengaturan/pengguna/baru"),
        }}
      />

      <KpiStrip
        ariaLabel="Ringkasan pengguna"
        activeId={activeKpi}
        onSelect={(id) => setStatus(id === "all" ? "all" : id)}
        items={[
          { id: "all", label: "Total pengguna", value: summary.all },
          { id: "active", label: "Pengguna aktif", value: summary.active },
          { id: "inactive", label: "Pengguna nonaktif", value: summary.inactive },
          { id: "locked", label: "Pengguna terkunci", value: summary.locked },
        ]}
      />

      <DataToolbar
        search={
          <SearchField
            key={searchKey}
            initialValue={query.q}
            onCommit={(value) => apply({ ...query, q: value, page: 1 })}
            placeholder="Cari nama, email, atau peran"
            ariaLabel="Cari pengguna berdasarkan nama, email, atau peran"
          />
        }
        filters={
          <FilterPopover
            label="Status"
            options={STATUS_OPTIONS}
            selected={query.status === "all" ? [] : [query.status]}
            onChange={(values) =>
              apply({
                ...query,
                status: (values[values.length - 1] ?? "all") as UserStatusFilter,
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
              onChange={(hidden) => applyDisplay({ ...query, hidden: hidden as UserColumnKey[] })}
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
        onSort={(key) => apply({ ...query, sort: key as UserSortKey, dir: query.sort === key && query.dir === "asc" ? "desc" : "asc", page: 1 })}
        onRowClick={(user) => router.push(`/pengaturan/pengguna/${user.id}`)}
        ariaLabel="Daftar pengguna"
        minWidth={760}
        emptyState={
          <EmptyState
            title="Tidak ada pengguna yang cocok."
            description={
              hasFilters
                ? "Ubah kata kunci atau hapus filter yang aktif."
                : "Belum ada pengguna. Tambahkan pengguna pertama."
            }
            action={
              hasFilters ? (
                <Button variant="secondary" size="xs" onClick={resetFilters}>
                  Reset filter
                </Button>
              ) : (
                <Button size="xs" onClick={() => router.push("/pengaturan/pengguna/baru")}>
                  Tambah pengguna
                </Button>
              )
            }
          />
        }
        renderRowActions={(user) => (
          <div className="flex items-center justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 max-md:opacity-100">
            <IconButton
              icon={Pencil}
              label={`Ubah ${user.name}`}
              title="Ubah"
              variant="ghost"
              size="sm"
              onClick={() => router.push(`/pengaturan/pengguna/${user.id}`)}
            />
            <UserStatusToggle userId={user.id} status={user.status} name={user.name} />
          </div>
        )}
      />

      <DataPagination
        page={page}
        pageSize={query.pageSize}
        total={filtered.length}
        pageSizeOptions={USER_PAGE_SIZE_OPTIONS}
        onPageChange={(nextPage) => apply({ ...query, page: nextPage })}
        onPageSizeChange={(pageSize) => apply({ ...query, pageSize, page: 1 })}
      />
    </div>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui/alert";
import { DataPageHeader } from "@/components/data/page-header";
import { KpiStrip } from "@/components/data/kpi-strip";
import { DataPagination } from "@/components/data/data-pagination";
import { apiCall, type ClientSummary } from "./api";
import { ArchiveClientModal } from "./archive-modal";
import {
  ClientDetailModal,
  type Assignment,
  type Company,
  type Consultant,
} from "./client-detail-modal";
import { ClientFormModal, type ClientRecord } from "./client-form";
import {
  CLIENT_PAGE_SIZE_OPTIONS,
  parseClientQuery,
  clientQueryToApiParams,
  clientQueryToSearch,
  hasClientFilters,
  type ClientColumnKey,
  type ClientDensity,
  type ClientQuery,
  type ClientSortKey,
  type ClientStatusFilter,
  type ClientTypeFilter,
} from "./client-params";
import { ClientTable } from "./client-table";
import { ClientToolbar } from "./client-toolbar";

type ClientKpiId = "all" | "active" | "archived" | "unassigned";

type ListMeta = { page?: number; page_size?: number; total?: number };

type ModalState =
  | { kind: "create" }
  | { kind: "edit"; client: ClientRecord }
  | {
      kind: "detail";
      client: ClientRecord;
      companies: Company[];
      assignments: Assignment[];
      consultants: Consultant[];
    }
  | { kind: "archive"; clientId: string; clientName: string }
  | null;

function activeKpiOf(query: ClientQuery): ClientKpiId | null {
  if (query.q || query.type) return null;

  if (query.assigned === "none") {
    return query.status === "active" ? "unassigned" : null;
  }
  if (query.status === "all") return "all";
  if (query.status === "active") return "active";
  if (query.status === "archived") return "archived";
  return null;
}

export function ClientManager({
  canWrite,
  canAssign,
  initialClients,
  initialMeta,
  initialSummary,
  initialQuery,
}: {
  canWrite: boolean;
  canAssign: boolean;
  initialClients: ClientRecord[];
  initialMeta: ListMeta;
  initialSummary: ClientSummary;
  initialQuery: ClientQuery;
}) {
  const { showToast } = useToast();
  const [clients, setClients] = useState(initialClients);
  const [meta, setMeta] = useState<ListMeta>(initialMeta);
  const [summary, setSummary] = useState<ClientSummary>(initialSummary);
  const [query, setQuery] = useState<ClientQuery>(initialQuery);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>(null);
  const [lastSynced, setLastSynced] = useState("baru saja");
  const [searchKey, setSearchKey] = useState(0);
  const requestSeq = useRef(0);

  const load = useCallback(async (next: ClientQuery) => {
    const seq = requestSeq.current + 1;
    requestSeq.current = seq;
    setLoading(true);

    const result = await apiCall<ClientRecord[]>(
      `/api/v1/clients?${clientQueryToApiParams(next).toString()}`,
    );

    if (seq !== requestSeq.current) return;

    setLoading(false);

    if (!result.ok) {
      showToast(result.message ?? "Daftar klien gagal dimuat.", "error");
      return;
    }

    setLastSynced("baru saja");
    setClients(result.data ?? []);
    setMeta(result.meta ?? {});
    if (result.meta?.summary) setSummary(result.meta.summary);
  }, [showToast]);

  useEffect(() => {
    function onPopState() {
      const next = parseClientQuery(new URLSearchParams(window.location.search));
      setQuery(next);
      setSearchKey((value) => value + 1);
      void load(next);
    }

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [load]);

  function syncUrl(next: ClientQuery) {
    const search = clientQueryToSearch(next);
    const url = search
      ? `${window.location.pathname}?${search}`
      : window.location.pathname;
    window.history.replaceState(null, "", url);
  }

  function apply(next: ClientQuery) {
    setQuery(next);
    syncUrl(next);
    void load(next);
  }

  function applyDisplay(next: ClientQuery) {
    setQuery(next);
    syncUrl(next);
  }

  function notify(message: string) {
    showToast(message, "success");
    void load(query);
  }

  async function openDetail(client: ClientRecord) {
    setBusyId(client.id);
    const [detail, companyList, assignmentList, consultantList] = await Promise.all([
      apiCall<ClientRecord>(`/api/v1/clients/${client.id}`),
      apiCall<Company[]>(`/api/v1/clients/${client.id}/companies?page_size=100`),
      apiCall<Assignment[]>(`/api/v1/clients/${client.id}/assignments`),
      canAssign ? apiCall<Consultant[]>("/api/v1/consultants") : Promise.resolve(null),
    ]);
    setBusyId(null);

    if (!detail.ok || !detail.data) {
      showToast(detail.message ?? "Detail klien gagal dimuat.", "error");
      return;
    }

    setModal({
      kind: "detail",
      client: detail.data,
      companies: companyList.data ?? [],
      assignments: assignmentList.data ?? [],
      consultants: consultantList?.data ?? [],
    });
  }

  function recalc(next: ClientQuery): ClientQuery {
    return { ...next, page: 1 };
  }

  const hasFilters = hasClientFilters(query);
  const activeKpi = activeKpiOf(query);
  const total = meta.total ?? 0;

  return (
    <div className="flex h-full flex-col bg-white text-zinc-900">
      <DataPageHeader
        title="Klien"
        description="Kelola identitas klien, perusahaan, dan penugasan konsultan."
        meta={`Diperbarui ${lastSynced}`}
        refreshing={loading}
        refreshLabel="Muat ulang daftar klien"
        onRefresh={() => void load(query)}
        primaryAction={
          canWrite
            ? { label: "Tambah klien", onClick: () => setModal({ kind: "create" }) }
            : undefined
        }
      />

      <KpiStrip
        ariaLabel="Ringkasan klien"
        activeId={activeKpi}
        onSelect={(id) => {
          const base = recalc({ ...query, q: "", type: "", assigned: "" });
          setSearchKey((value) => value + 1);

          if (id === "all") apply({ ...base, status: "all" });
          if (id === "active") apply({ ...base, status: "active" });
          if (id === "archived") apply({ ...base, status: "archived" });
          if (id === "unassigned") apply({ ...base, status: "active", assigned: "none" });
        }}
        items={[
          { id: "all", label: "Total klien", value: summary.total },
          { id: "active", label: "Klien aktif", value: summary.active },
          { id: "archived", label: "Klien diarsipkan", value: summary.archived },
          { id: "unassigned", label: "Belum ditugaskan", value: summary.unassigned },
        ]}
      />

      <ClientToolbar
        query={query}
        hasFilters={hasFilters}
        onSearch={(value) => apply(recalc({ ...query, q: value }))}
        onTypeChange={(value: ClientTypeFilter) => apply(recalc({ ...query, type: value }))}
        onStatusChange={(value: ClientStatusFilter) => apply(recalc({ ...query, status: value }))}
        onReset={() => {
          setSearchKey((value) => value + 1);
          apply(recalc({ ...query, q: "", type: "", status: "active", assigned: "" }));
        }}
        onDensityChange={(value: ClientDensity) => applyDisplay({ ...query, density: value })}
        onHiddenChange={(hidden: ClientColumnKey[]) => applyDisplay({ ...query, hidden })}
        searchKey={searchKey}
      />

      <ClientTable
        rows={clients}
        hidden={query.hidden}
        sort={query.sort}
        dir={query.dir}
        density={query.density}
        loading={loading}
        busyId={busyId}
        selectedId={modal?.kind === "detail" ? modal.client.id : null}
        canWrite={canWrite}
        hasFilters={hasFilters}
        onSort={(key: ClientSortKey) =>
          apply({
            ...query,
            page: 1,
            sort: key,
            dir: query.sort === key && query.dir === "asc" ? "desc" : "asc",
          })
        }
        onOpen={(client) => void openDetail(client)}
        onEdit={(client) => setModal({ kind: "edit", client })}
        onArchive={(client) =>
          setModal({ kind: "archive", clientId: client.id, clientName: client.name })
        }
        onResetFilters={() => {
          setSearchKey((value) => value + 1);
          apply(recalc({ ...query, q: "", type: "", status: "active", assigned: "" }));
        }}
      />

      <DataPagination
        page={query.page}
        pageSize={query.pageSize}
        total={total}
        pageSizeOptions={CLIENT_PAGE_SIZE_OPTIONS}
        onPageChange={(page) => apply({ ...query, page })}
        onPageSizeChange={(pageSize) => apply({ ...query, pageSize, page: 1 })}
      />

      {modal?.kind === "create" ? (
        <ClientFormModal
          mode="create"
          onClose={() => setModal(null)}
          onSaved={(message) => {
            setModal(null);
            notify(message);
          }}
        />
      ) : null}

      {modal?.kind === "edit" ? (
        <ClientFormModal
          mode="edit"
          client={modal.client}
          onClose={() => setModal(null)}
          onSaved={(message) => {
            setModal(null);
            notify(message);
          }}
        />
      ) : null}

      {modal?.kind === "detail" ? (
        <ClientDetailModal
          client={modal.client}
          companies={modal.companies}
          assignments={modal.assignments}
          consultants={modal.consultants}
          canWrite={canWrite}
          canAssign={canAssign}
          onClose={() => setModal(null)}
          onEdit={(client) => setModal({ kind: "edit", client })}
          onArchive={(client) =>
            setModal({ kind: "archive", clientId: client.id, clientName: client.name })
          }
          onChanged={notify}
        />
      ) : null}

      {modal?.kind === "archive" ? (
        <ArchiveClientModal
          clientId={modal.clientId}
          clientName={modal.clientName}
          onClose={() => setModal(null)}
          onArchived={(message) => {
            setModal(null);
            notify(message);
          }}
        />
      ) : null}
    </div>
  );
}
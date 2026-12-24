"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiChevronsLeft,
  FiChevronsRight,
  FiColumns,
  FiDownload,
  FiFilter,
  FiPlus,
  FiRefreshCw,
} from "react-icons/fi";
import Button from "@/src/components/ui/Button";
import Modal from "@/src/components/ui/Modal";
import Form from "@/src/components/ui/Form";
import FormMessage from "@/src/components/ui/FormMessage";
import { TextField } from "@/src/components/ui/TextField";
import { DateField } from "@/src/components/ui/DateField";
import { SelectDropdown } from "@/src/components/ui/SelectDropdown";
import ActionMenu from "@/src/components/ui/ActionMenu";
import ExportModal from "@/src/components/ui/ExportModal";
import DataGrid, {
  gridCellClass,
  gridRowClass,
  type DataGridColumn,
} from "@/src/components/ui/DataGrid";
import { MESSAGES } from "@/src/lib/messages";
import { ambilOpsiKlien, type OpsiKlien } from "@/src/lib/opsi-klien";
import { parseAngkaId } from "@/src/lib/impor";

interface PeriodeRow {
  id: string;
  klienId: string;
  klienNama: string | null;
  nama: string;
  tanggalMulai: string;
  tanggalAkhir: string;
  status: string;
}

interface Draft {
  klienId: string;
  nama: string;
  tanggalMulai: string;
  tanggalAkhir: string;
}

const EMPTY_DRAFT: Draft = {
  klienId: "",
  nama: "",
  tanggalMulai: "",
  tanggalAkhir: "",
};

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "review", label: "Review" },
  { value: "terkunci", label: "Terkunci" },
];

type ColKey = "nama" | "klien" | "periode" | "status" | "aksi";

const ALL_COLUMNS: (DataGridColumn & { key: ColKey; toggleable: boolean })[] = [
  { key: "nama", label: "Nama", sortKey: "nama", toggleable: false },
  { key: "klien", label: "Klien", sortKey: "klien", toggleable: true },
  { key: "periode", label: "Periode", sortKey: "mulai", toggleable: true },
  { key: "status", label: "Status", sortKey: "status", toggleable: true },
  { key: "aksi", label: "Aksi", toggleable: false },
];

type SortKey = "nama" | "klien" | "mulai" | "status";

type ModalKind = "create" | "edit" | "delete" | "saldo-awal";

interface SaldoAwalRow {
  akunId: string;
  kode: string;
  nama: string;
  debet: string;
  kredit: string;
}

function formatTanggal(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

function cellValue(row: PeriodeRow, key: ColKey): string {
  switch (key) {
    case "nama":
      return row.nama;
    case "klien":
      return row.klienNama ?? "";
    case "periode":
      return `${formatTanggal(row.tanggalMulai)} s/d ${formatTanggal(row.tanggalAkhir)}`;
    case "status":
      return row.status;
    case "aksi":
      return "";
  }
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function PeriodeList() {
  const [klienOptions, setKlienOptions] = useState<OpsiKlien[]>([]);
  const [klienFilter, setKlienFilter] = useState("");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "mulai",
    dir: "asc",
  });
  const [hiddenCols, setHiddenCols] = useState<Set<ColKey>>(new Set());
  const [colOpen, setColOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [rows, setRows] = useState<PeriodeRow[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [modalKind, setModalKind] = useState<ModalKind | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportRequest, setExportRequest] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedKlienId, setSelectedKlienId] = useState("");
  const [selectedLabel, setSelectedLabel] = useState("");
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saldoPeriode, setSaldoPeriode] = useState<PeriodeRow | null>(null);
  const [saldoBaris, setSaldoBaris] = useState<SaldoAwalRow[]>([]);
  const [saldoError, setSaldoError] = useState<string | null>(null);
  const [saldoLoading, setSaldoLoading] = useState(false);
  const [saldoSaving, setSaldoSaving] = useState(false);
  const colRef = useRef<HTMLDivElement>(null);
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    ambilOpsiKlien(controller.signal)
      .then((options) => {
        if (!controller.signal.aborted) {
          setKlienOptions(options);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setKlienOptions([]);
        }
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 400);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!colOpen && !filterOpen) {
      return;
    }
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (colRef.current && !colRef.current.contains(target)) {
        setColOpen(false);
      }
      if (filterRef.current && !filterRef.current.contains(target)) {
        setFilterOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [colOpen, filterOpen]);

  useEffect(() => {
    const controller = new AbortController();
    async function loadRows() {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          q: debouncedQuery,
          sort: sort.key,
          dir: sort.dir,
          page: String(page),
          pageSize: String(pageSize),
          klienId: klienFilter,
        });
        if (statusFilter.size > 0) {
          params.set("status", [...statusFilter].join(","));
        }
        const response = await fetch(`/api/periode?${params}`, {
          signal: controller.signal,
        });
        const data = await response.json().catch(() => null);
        if (!data?.ok) {
          throw new Error(MESSAGES.COMMON_NETWORK_ERROR);
        }
        setRows(data.data.rows);
        setTotal(data.data.total);
        setTotalPages(data.data.totalPages);
        if (data.data.page !== page) {
          setPage(data.data.page);
        }
      } catch {
        if (!controller.signal.aborted) {
          setRows([]);
          setTotal(0);
          setTotalPages(1);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }
    void loadRows();
    return () => controller.abort();
  }, [klienFilter, debouncedQuery, statusFilter, sort, page, pageSize, refreshKey]);

  const visibleColumns = ALL_COLUMNS.filter((c) => !hiddenCols.has(c.key));
  const activeFilterCount = statusFilter.size;
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;

  const klienFilterOptions = [
    { value: "", label: "Semua klien" },
    ...klienOptions.map((option) => ({ value: option.id, label: option.nama })),
  ];

  function toggleColumn(key: ColKey) {
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  function toggleStatusFilter(value: string) {
    setStatusFilter((prev) => {
      const next = new Set(prev);
      if (next.has(value)) {
        next.delete(value);
      } else {
        next.add(value);
      }
      return next;
    });
    setPage(1);
  }

  function openCreate() {
    setSelectedId(null);
    setSelectedKlienId("");
    setDraft({
      ...EMPTY_DRAFT,
      klienId: UUID_RE.test(klienFilter) ? klienFilter : "",
    });
    setFormError(null);
    setModalKind("create");
  }

  function openEdit(row: PeriodeRow) {
    setSelectedId(row.id);
    setSelectedKlienId(row.klienId);
    setDraft({
      klienId: row.klienId,
      nama: row.nama,
      tanggalMulai: row.tanggalMulai,
      tanggalAkhir: row.tanggalAkhir,
    });
    setFormError(null);
    setModalKind("edit");
  }

  function openDelete(row: PeriodeRow) {
    setSelectedId(row.id);
    setSelectedKlienId(row.klienId);
    setSelectedLabel(row.nama);
    setDeleteError(null);
    setModalKind("delete");
  }

  async function ambilHalamanEkspor(halaman: number, ukuran: number) {
    const exportKeys = visibleColumns
      .map((c) => c.key)
      .filter((key) => key !== "aksi");
    const params = new URLSearchParams({
      q: debouncedQuery,
      sort: sort.key,
      dir: sort.dir,
      page: String(halaman),
      pageSize: String(ukuran),
      klienId: klienFilter,
    });
    if (statusFilter.size > 0) {
      params.set("status", [...statusFilter].join(","));
    }
    const response = await fetch(`/api/periode?${params}`);
    const data = await response.json().catch(() => null);
    if (!data?.ok) {
      throw new Error(data?.message ?? MESSAGES.EKSPOR_GAGAL);
    }
    return {
      total: data.data.total as number,
      baris: (data.data.rows as PeriodeRow[]).map((row) =>
        exportKeys.map((key) => cellValue(row, key)),
      ),
    };
  }

  async function onSubmitPeriode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const targetKlienId = selectedId ? selectedKlienId : draft.klienId;
    if (
      !targetKlienId ||
      !draft.nama.trim() ||
      !draft.tanggalMulai ||
      !draft.tanggalAkhir
    ) {
      setFormError(MESSAGES.PERIODE_INVALID_DATA);
      return;
    }
    setSubmitting(true);
    const payload = {
      nama: draft.nama.trim(),
      tanggalMulai: draft.tanggalMulai,
      tanggalAkhir: draft.tanggalAkhir,
    };
    try {
      const response = await fetch(
        selectedId
          ? `/api/klien/${targetKlienId}/periode/${selectedId}`
          : `/api/klien/${targetKlienId}/periode`,
        {
          method: selectedId ? "PUT" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setFormError(data?.message ?? MESSAGES.PERIODE_INVALID_DATA);
        setSubmitting(false);
        return;
      }
      setSubmitting(false);
      setModalKind(null);
      if (!selectedId) {
        setPage(1);
      }
      setRefreshKey((key) => key + 1);
    } catch {
      setFormError(MESSAGES.COMMON_NETWORK_ERROR);
      setSubmitting(false);
    }
  }

  async function onConfirmDelete() {
    if (!selectedKlienId || !selectedId) {
      return;
    }
    setDeleteError(null);
    setDeleting(true);
    try {
      const response = await fetch(
        `/api/klien/${selectedKlienId}/periode/${selectedId}`,
        { method: "DELETE" },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setDeleteError(data?.message ?? MESSAGES.PERIODE_NOT_FOUND);
        setDeleting(false);
        return;
      }
      setDeleting(false);
      setModalKind(null);
      setRefreshKey((key) => key + 1);
    } catch {
      setDeleteError(MESSAGES.COMMON_NETWORK_ERROR);
      setDeleting(false);
    }
  }

  async function openSaldoAwal(periode: PeriodeRow) {
    setSaldoPeriode(periode);
    setSaldoBaris([]);
    setSaldoError(null);
    setModalKind("saldo-awal");
    setSaldoLoading(true);
    try {
      const response = await fetch(
        `/api/klien/${periode.klienId}/periode/${periode.id}/saldo-awal`,
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setSaldoError(data?.message ?? MESSAGES.SALDO_AWAL_INVALID_DATA);
        setSaldoLoading(false);
        return;
      }
      setSaldoBaris(
        (data.data.baris as SaldoAwalRow[]).map((row) => ({
          akunId: row.akunId,
          kode: row.kode,
          nama: row.nama,
          debet: Number(row.debet) === 0 ? "" : row.debet,
          kredit: Number(row.kredit) === 0 ? "" : row.kredit,
        })),
      );
      setSaldoLoading(false);
    } catch {
      setSaldoError(MESSAGES.COMMON_NETWORK_ERROR);
      setSaldoLoading(false);
    }
  }

  function hitungTotalSaldo() {
    let totalDebet = 0;
    let totalKredit = 0;
    let valid = true;
    for (const row of saldoBaris) {
      for (const [side, text] of [
        ["debet", row.debet],
        ["kredit", row.kredit],
      ] as const) {
        if (!text.trim()) {
          continue;
        }
        const value = parseAngkaId(text);
        if (value === null || value < 0) {
          valid = false;
          continue;
        }
        if (side === "debet") {
          totalDebet += value;
        } else {
          totalKredit += value;
        }
      }
    }
    return { totalDebet, totalKredit, valid };
  }

  async function onSubmitSaldoAwal() {
    if (!saldoPeriode) {
      return;
    }
    setSaldoError(null);
    const baris: { akunId: string; debet: string; kredit: string }[] = [];
    for (const row of saldoBaris) {
      const debet = row.debet.trim() ? parseAngkaId(row.debet) : 0;
      const kredit = row.kredit.trim() ? parseAngkaId(row.kredit) : 0;
      if (
        debet === null ||
        kredit === null ||
        debet < 0 ||
        kredit < 0 ||
        (debet > 0 && kredit > 0)
      ) {
        setSaldoError(MESSAGES.SALDO_AWAL_INVALID_DATA);
        return;
      }
      if (debet > 0 || kredit > 0) {
        baris.push({
          akunId: row.akunId,
          debet: String(debet),
          kredit: String(kredit),
        });
      }
    }
    setSaldoSaving(true);
    try {
      const response = await fetch(
        `/api/klien/${saldoPeriode.klienId}/periode/${saldoPeriode.id}/saldo-awal`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ baris }),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setSaldoError(data?.message ?? MESSAGES.SALDO_AWAL_INVALID_DATA);
        setSaldoSaving(false);
        return;
      }
      setSaldoSaving(false);
      setModalKind(null);
    } catch {
      setSaldoError(MESSAGES.COMMON_NETWORK_ERROR);
      setSaldoSaving(false);
    }
  }

  const saldoTotal = hitungTotalSaldo();
  const formatRupiah = (value: number) =>
    new Intl.NumberFormat("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);

  function gridFooter(opts: {
    pageSize: number;
    setPageSize: (value: number) => void;
    setPage: (value: number) => void;
    currentPage: number;
    totalPages: number;
    start: number;
    count: number;
    total: number;
    onReload: () => void;
  }) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-zinc-600">
        <div className="flex flex-wrap items-center gap-1">
          <SelectDropdown
            label="Baris per halaman"
            hideLabel
            value={String(opts.pageSize)}
            onChange={(event) => {
              opts.setPageSize(Number(event.target.value));
              opts.setPage(1);
            }}
            options={[
              { value: "10", label: "10" },
              { value: "25", label: "25" },
              { value: "50", label: "50" },
            ]}
          />
          <Button
            size="icon"
            variant="secondary"
            disabled={opts.currentPage <= 1}
            onClick={() => opts.setPage(1)}
            ariaLabel="Halaman pertama"
          >
            <FiChevronsLeft size={16} />
          </Button>
          <Button
            size="icon"
            variant="secondary"
            disabled={opts.currentPage <= 1}
            onClick={() => opts.setPage(opts.currentPage - 1)}
            ariaLabel="Halaman sebelumnya"
          >
            <FiChevronLeft size={16} />
          </Button>
          <span>
            Halaman {opts.currentPage} dari {opts.totalPages}
          </span>
          <Button
            size="icon"
            variant="secondary"
            disabled={opts.currentPage >= opts.totalPages}
            onClick={() => opts.setPage(opts.currentPage + 1)}
            ariaLabel="Halaman berikutnya"
          >
            <FiChevronRight size={16} />
          </Button>
          <Button
            size="icon"
            variant="secondary"
            disabled={opts.currentPage >= opts.totalPages}
            onClick={() => opts.setPage(opts.totalPages)}
            ariaLabel="Halaman terakhir"
          >
            <FiChevronsRight size={16} />
          </Button>
          <Button
            size="icon"
            variant="secondary"
            onClick={opts.onReload}
            ariaLabel="Muat ulang"
          >
            <FiRefreshCw size={14} />
          </Button>
        </div>
        <p>
          Menampilkan {opts.count === 0 ? 0 : opts.start + 1}–
          {opts.start + opts.count} dari {opts.total} data
        </p>
      </div>
    );
  }

  function renderPeriodeForm() {
    return (
      <Form onSubmit={onSubmitPeriode}>
        {modalKind === "create" ? (
          <SelectDropdown
            label="Klien"
            name="klienId"
            required
            value={draft.klienId}
            onChange={(event) =>
              setDraft((prev) => ({ ...prev, klienId: event.target.value }))
            }
            placeholder="Pilih klien"
            options={klienOptions.map((option) => ({
              value: option.id,
              label: option.nama,
            }))}
          />
        ) : null}
        <TextField
          label="Nama periode"
          name="nama"
          required
          maxLength={120}
          placeholder="2026"
          value={draft.nama}
          onChange={(event) =>
            setDraft((prev) => ({ ...prev, nama: event.target.value }))
          }
        />
        <DateField
          label="Tanggal mulai"
          name="tanggalMulai"
          required
          value={draft.tanggalMulai}
          onChange={(event) =>
            setDraft((prev) => ({ ...prev, tanggalMulai: event.target.value }))
          }
        />
        <DateField
          label="Tanggal akhir"
          name="tanggalAkhir"
          required
          value={draft.tanggalAkhir}
          onChange={(event) =>
            setDraft((prev) => ({ ...prev, tanggalAkhir: event.target.value }))
          }
        />
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setModalKind(null)}
          >
            Batal
          </Button>
          <Button type="submit" loading={submitting}>
            {modalKind === "edit" ? "Simpan" : "Tambah periode"}
          </Button>
        </div>
        {formError ? <FormMessage text={formError} /> : null}
      </Form>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-semibold text-primary">Periode Buku</h1>

      <div className="flex flex-col gap-3 border border-zinc-200 bg-inverse p-3 lg:flex-row lg:items-end">
        <div className="min-w-56 flex-1">
          <TextField
            label="Cari"
            hideLabel
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Cari…"
          />
        </div>
        <div className="w-72 shrink-0">
          <SelectDropdown
            label="Klien"
            hideLabel
            name="klienId"
            value={klienFilter}
            onChange={(event) => {
              setKlienFilter(event.target.value);
              setPage(1);
            }}
            options={klienFilterOptions}
          />
        </div>
        <div ref={filterRef} className="relative shrink-0">
          <Button
            variant="secondary"
            onClick={() => setFilterOpen((current) => !current)}
            ariaLabel="Filter"
          >
            <FiFilter size={16} />
            Filter
            {activeFilterCount > 0 ? (
              <span className="rounded-full bg-primary px-1.5 text-[10px] text-inverse">
                {activeFilterCount}
              </span>
            ) : null}
          </Button>
          {filterOpen ? (
            <div className="absolute left-0 top-full z-30 mt-1 w-56 border border-zinc-200 bg-inverse pt-2 shadow-lg lg:left-auto lg:right-0">
              <p className="px-3 text-xs font-semibold text-zinc-500">Status</p>
              {STATUS_OPTIONS.map((option) => {
                const checked = statusFilter.has(option.value);
                return (
                  <label
                    key={option.value}
                    className={`flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-zinc-50 ${checked ? "bg-primary/10" : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleStatusFilter(option.value)}
                      className="accent-primary"
                    />
                    {option.label}
                  </label>
                );
              })}
            </div>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              setExportRequest((value) => value + 1);
              setExportOpen(true);
            }}
          >
            <FiDownload size={16} />
            Export
          </Button>
        </div>
        <div ref={colRef} className="relative shrink-0">
          <Button
            variant="secondary"
            onClick={() => setColOpen((current) => !current)}
            ariaLabel="Kolom"
          >
            <FiColumns size={16} />
            Kolom
            <FiChevronDown size={14} />
          </Button>
          {colOpen ? (
            <div className="absolute right-0 top-full z-30 mt-1 max-h-72 w-52 overflow-y-auto border border-zinc-200 bg-inverse shadow-lg">
              {ALL_COLUMNS.filter((c) => c.toggleable).map((column) => {
                const checked = !hiddenCols.has(column.key);
                return (
                  <label
                    key={column.key}
                    className={`flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-zinc-50 ${checked ? "bg-primary/10" : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleColumn(column.key)}
                      className="accent-primary"
                    />
                    {column.label}
                  </label>
                );
              })}
            </div>
          ) : null}
        </div>
        <Button className="shrink-0 lg:ml-auto" onClick={openCreate}>
          <FiPlus size={18} />
          Tambah periode
        </Button>
      </div>

      <div
        className={`flex min-h-0 flex-1 flex-col ${loading ? "opacity-60" : ""}`}
      >
        <DataGrid
          title="Data Periode"
          columns={visibleColumns}
          sort={sort}
          onSort={(key) => {
            const sortKey = key as SortKey;
            setSort((prev) =>
              prev.key === sortKey
                ? { key: sortKey, dir: prev.dir === "asc" ? "desc" : "asc" }
                : { key: sortKey, dir: "asc" },
            );
            setPage(1);
          }}
          footer={gridFooter({
            pageSize,
            setPageSize,
            setPage,
            currentPage,
            totalPages,
            start,
            count: rows.length,
            total,
            onReload: () => {
              setPage(1);
              setRefreshKey((key) => key + 1);
            },
          })}
        >
          {rows.map((row) => (
            <tr key={row.id} className={gridRowClass}>
              {visibleColumns.map((column) => (
                <td key={column.key} className={gridCellClass}>
                  {column.key === "nama" ? (
                    <span className="font-medium">{row.nama}</span>
                  ) : column.key === "aksi" ? (
                    <ActionMenu
                      items={[
                        {
                          label: "Saldo awal",
                          onClick: () => void openSaldoAwal(row),
                        },
                        { label: "Edit", onClick: () => openEdit(row) },
                        { label: "Hapus", onClick: () => openDelete(row) },
                      ]}
                    />
                  ) : (
                    cellValue(row, column.key)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </DataGrid>
      </div>

      <Modal
        open={modalKind !== null}
        onClose={() => setModalKind(null)}
        wide={modalKind === "saldo-awal"}
        title={
          modalKind === "create"
            ? "Tambah periode"
            : modalKind === "edit"
              ? "Edit Periode"
              : modalKind === "saldo-awal"
                ? "Saldo awal"
                : "Hapus Periode"
        }
      >
        {modalKind === "create" || modalKind === "edit"
          ? renderPeriodeForm()
          : null}
        {modalKind === "saldo-awal" ? (
          <div className="flex flex-col gap-4">
            {saldoLoading ? (
              <div className="min-h-40" />
            ) : (
              <div className="max-h-[50vh] overflow-auto border border-zinc-200">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 z-10 bg-zinc-100 text-zinc-600 shadow-sm">
                    <tr>
                      <th className="px-4 py-3 font-medium">Kode</th>
                      <th className="px-4 py-3 font-medium">Nama akun</th>
                      <th className="px-4 py-3 font-medium">Debet</th>
                      <th className="px-4 py-3 font-medium">Kredit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {saldoBaris.map((row) => (
                      <tr key={row.akunId} className={gridRowClass}>
                        <td className={gridCellClass}>{row.kode}</td>
                        <td className={gridCellClass}>{row.nama}</td>
                        <td className={gridCellClass}>
                          <input
                            aria-label={`Debet ${row.kode}`}
                            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-right font-normal outline-none focus:border-primary"
                            value={row.debet}
                            onChange={(event) =>
                              setSaldoBaris((prev) =>
                                prev.map((item) =>
                                  item.akunId === row.akunId
                                    ? { ...item, debet: event.target.value }
                                    : item,
                                ),
                              )
                            }
                          />
                        </td>
                        <td className={gridCellClass}>
                          <input
                            aria-label={`Kredit ${row.kode}`}
                            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-right font-normal outline-none focus:border-primary"
                            value={row.kredit}
                            onChange={(event) =>
                              setSaldoBaris((prev) =>
                                prev.map((item) =>
                                  item.akunId === row.akunId
                                    ? { ...item, kredit: event.target.value }
                                    : item,
                                ),
                              )
                            }
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="flex flex-col gap-1 text-sm text-zinc-700">
              <p className="flex">
                <span className="w-24 shrink-0">Total debet</span>
                <span className="w-4 shrink-0">:</span>
                <span>{formatRupiah(saldoTotal.totalDebet)}</span>
              </p>
              <p className="flex">
                <span className="w-24 shrink-0">Total kredit</span>
                <span className="w-4 shrink-0">:</span>
                <span>{formatRupiah(saldoTotal.totalKredit)}</span>
              </p>
              <p className="flex">
                <span className="w-24 shrink-0">Status</span>
                <span className="w-4 shrink-0">:</span>
                <span>
                  {saldoTotal.valid &&
                  Math.round(saldoTotal.totalDebet * 100) ===
                    Math.round(saldoTotal.totalKredit * 100)
                    ? "Seimbang"
                    : "Belum seimbang"}
                </span>
              </p>
            </div>
            <div className="sticky bottom-0 flex justify-end bg-inverse py-2">
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setModalKind(null)}
                >
                  Batal
                </Button>
                <Button
                  loading={saldoSaving}
                  disabled={saldoLoading}
                  onClick={() => void onSubmitSaldoAwal()}
                >
                  Simpan
                </Button>
              </div>
            </div>
            {saldoError ? <FormMessage text={saldoError} /> : null}
          </div>
        ) : null}
        {modalKind === "delete" ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-zinc-600">
              Hapus periode{" "}
              <span className="font-medium text-zinc-900">{selectedLabel}</span>?
              Saldo awal periode ini ikut terhapus.
            </p>
            {deleteError ? <FormMessage text={deleteError} /> : null}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setModalKind(null)}
              >
                Batal
              </Button>
              <Button type="button" loading={deleting} onClick={onConfirmDelete}>
                Hapus
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        namaFile="periode.csv"
        header={visibleColumns
          .filter((c) => c.key !== "aksi")
          .map((c) => c.label)}
        requestId={exportRequest}
        ambilHalaman={ambilHalamanEkspor}
      />
    </>
  );
}

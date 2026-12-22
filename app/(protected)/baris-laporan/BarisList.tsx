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

interface BarisRow {
  id: string;
  klienId: string;
  klienNama: string | null;
  jenis: string;
  kode: string;
  nama: string;
  urutan: number;
  indukId: string | null;
  indukKode: string | null;
  perlakuan: string;
}

interface Draft {
  klienId: string;
  jenis: string;
  kode: string;
  nama: string;
  urutan: string;
  perlakuan: string;
  indukId: string;
}

const EMPTY_DRAFT: Draft = {
  klienId: "",
  jenis: "nrc",
  kode: "",
  nama: "",
  urutan: "0",
  perlakuan: "lainnya",
  indukId: "",
};

const JENIS_OPTIONS = [
  { value: "nrc", label: "NRC" },
  { value: "lr", label: "LR" },
  { value: "nrc_pajak", label: "NRC Pajak" },
  { value: "lr_pajak", label: "LR Pajak" },
];

const PERLAKUAN_OPTIONS = [
  { value: "aset", label: "Aset" },
  { value: "hutang_modal", label: "Hutang/Modal" },
  { value: "pendapatan", label: "Pendapatan" },
  { value: "hpp", label: "HPP" },
  { value: "biaya", label: "Biaya" },
  { value: "subtotal", label: "Subtotal" },
  { value: "lainnya", label: "Lainnya" },
];

function jenisLabel(value: string): string {
  return JENIS_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

function perlakuanLabel(value: string): string {
  return (
    PERLAKUAN_OPTIONS.find((option) => option.value === value)?.label ?? value
  );
}

type ColKey =
  | "kode"
  | "nama"
  | "klien"
  | "jenis"
  | "urutan"
  | "perlakuan"
  | "induk"
  | "aksi";

const ALL_COLUMNS: (DataGridColumn & { key: ColKey; toggleable: boolean })[] = [
  { key: "kode", label: "Kode", sortKey: "kode", toggleable: false },
  { key: "nama", label: "Nama", sortKey: "nama", toggleable: true },
  { key: "klien", label: "Klien", sortKey: "klien", toggleable: true },
  { key: "jenis", label: "Jenis", sortKey: "jenis", toggleable: true },
  { key: "urutan", label: "Urutan", sortKey: "urutan", toggleable: true },
  {
    key: "perlakuan",
    label: "Perlakuan",
    sortKey: "perlakuan",
    toggleable: true,
  },
  { key: "induk", label: "Induk", toggleable: true },
  { key: "aksi", label: "Aksi", toggleable: false },
];

type SortKey = "jenis" | "klien" | "kode" | "nama" | "urutan" | "perlakuan";

type ModalKind = "create" | "edit" | "delete";

function cellValue(row: BarisRow, key: ColKey): string {
  switch (key) {
    case "kode":
      return row.kode;
    case "nama":
      return row.nama;
    case "klien":
      return row.klienNama ?? "";
    case "jenis":
      return jenisLabel(row.jenis);
    case "urutan":
      return String(row.urutan);
    case "perlakuan":
      return perlakuanLabel(row.perlakuan);
    case "induk":
      return row.indukKode ?? "";
    case "aksi":
      return "";
  }
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function BarisList() {
  const [klienOptions, setKlienOptions] = useState<OpsiKlien[]>([]);
  const [klienFilter, setKlienFilter] = useState("");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [jenisFilter, setJenisFilter] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "urutan",
    dir: "asc",
  });
  const [hiddenCols, setHiddenCols] = useState<Set<ColKey>>(new Set());
  const [colOpen, setColOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [rows, setRows] = useState<BarisRow[]>([]);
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
  const [indukOptions, setIndukOptions] = useState<
    { id: string; kode: string; nama: string }[]
  >([]);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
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
        if (jenisFilter.size > 0) {
          params.set("jenis", [...jenisFilter].join(","));
        }
        const response = await fetch(`/api/baris-laporan?${params}`, {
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
  }, [
    klienFilter,
    debouncedQuery,
    jenisFilter,
    sort,
    page,
    pageSize,
    refreshKey,
  ]);

  const formKlienId = modalKind === "edit" ? selectedKlienId : draft.klienId;

  useEffect(() => {
    if (!formKlienId || modalKind === null || modalKind === "delete") {
      return;
    }
    const controller = new AbortController();
    async function loadIndukOptions() {
      try {
        const params = new URLSearchParams({ jenis: draft.jenis });
        const response = await fetch(
          `/api/klien/${formKlienId}/baris-laporan?${params}`,
          { signal: controller.signal },
        );
        const data = await response.json().catch(() => null);
        if (!controller.signal.aborted) {
          setIndukOptions(
            data?.ok
              ? (data.data.baris as { id: string; kode: string; nama: string }[])
              : [],
          );
        }
      } catch {
        if (!controller.signal.aborted) {
          setIndukOptions([]);
        }
      }
    }
    void loadIndukOptions();
    return () => controller.abort();
  }, [formKlienId, draft.jenis, modalKind, refreshKey]);

  const visibleColumns = ALL_COLUMNS.filter((c) => !hiddenCols.has(c.key));
  const activeFilterCount = jenisFilter.size;
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;

  const klienFilterOptions = [
    { value: "", label: "Semua klien" },
    ...klienOptions.map((option) => ({
      value: option.id,
      label: option.nama,
    })),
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

  function toggleJenisFilter(value: string) {
    setJenisFilter((prev) => {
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
    setIndukOptions([]);
    setFormError(null);
    setModalKind("create");
  }

  function openEdit(row: BarisRow) {
    setSelectedId(row.id);
    setSelectedKlienId(row.klienId);
    setDraft({
      klienId: row.klienId,
      jenis: row.jenis,
      kode: row.kode,
      nama: row.nama,
      urutan: String(row.urutan),
      perlakuan: row.perlakuan,
      indukId: row.indukId ?? "",
    });
    setFormError(null);
    setModalKind("edit");
  }

  function openDelete(row: BarisRow) {
    setSelectedId(row.id);
    setSelectedKlienId(row.klienId);
    setSelectedLabel(`${row.kode} — ${row.nama}`);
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
    if (jenisFilter.size > 0) {
      params.set("jenis", [...jenisFilter].join(","));
    }
    const response = await fetch(`/api/baris-laporan?${params}`);
    const data = await response.json().catch(() => null);
    if (!data?.ok) {
      throw new Error(data?.message ?? MESSAGES.EKSPOR_GAGAL);
    }
    return {
      total: data.data.total as number,
      baris: (data.data.rows as BarisRow[]).map((row) =>
        exportKeys.map((key) => cellValue(row, key)),
      ),
    };
  }

  async function onSubmitBaris(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const targetKlienId = selectedId ? selectedKlienId : draft.klienId;
    if (!targetKlienId) {
      setFormError(MESSAGES.KLIEN_NOT_FOUND);
      return;
    }
    const urutan = Number.parseInt(draft.urutan, 10);
    if (!Number.isInteger(urutan) || urutan < 0) {
      setFormError(MESSAGES.BARIS_LAPORAN_INVALID_DATA);
      return;
    }
    setSubmitting(true);
    const payload = {
      jenis: draft.jenis,
      kode: draft.kode.trim(),
      nama: draft.nama.trim(),
      urutan,
      perlakuan: draft.perlakuan,
      indukId: draft.indukId || null,
    };
    try {
      const response = await fetch(
        selectedId
          ? `/api/klien/${targetKlienId}/baris-laporan/${selectedId}`
          : `/api/klien/${targetKlienId}/baris-laporan`,
        {
          method: selectedId ? "PUT" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setFormError(data?.message ?? MESSAGES.BARIS_LAPORAN_INVALID_DATA);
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
        `/api/klien/${selectedKlienId}/baris-laporan/${selectedId}`,
        { method: "DELETE" },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setDeleteError(data?.message ?? MESSAGES.BARIS_LAPORAN_NOT_FOUND);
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

  function renderBarisForm() {
    return (
      <Form onSubmit={onSubmitBaris}>
        {modalKind === "create" ? (
          <SelectDropdown
            label="Klien"
            name="klienId"
            required
            value={draft.klienId}
            onChange={(event) => {
              setIndukOptions([]);
              setDraft((prev) => ({
                ...prev,
                klienId: event.target.value,
                indukId: "",
              }));
            }}
            placeholder="Pilih klien"
            options={klienOptions.map((option) => ({
              value: option.id,
              label: option.nama,
            }))}
          />
        ) : null}
        <SelectDropdown
          label="Jenis"
          name="jenis"
          required
          value={draft.jenis}
          onChange={(event) =>
            setDraft((prev) => ({
              ...prev,
              jenis: event.target.value,
              indukId: "",
            }))
          }
          options={JENIS_OPTIONS}
        />
        <TextField
          label="Kode baris"
          name="kode"
          required
          maxLength={32}
          value={draft.kode}
          onChange={(event) =>
            setDraft((prev) => ({ ...prev, kode: event.target.value }))
          }
        />
        <TextField
          label="Nama baris"
          name="nama"
          required
          maxLength={200}
          value={draft.nama}
          onChange={(event) =>
            setDraft((prev) => ({ ...prev, nama: event.target.value }))
          }
        />
        <TextField
          label="Urutan"
          name="urutan"
          type="number"
          required
          value={draft.urutan}
          onChange={(event) =>
            setDraft((prev) => ({ ...prev, urutan: event.target.value }))
          }
        />
        <SelectDropdown
          label="Perlakuan"
          name="perlakuan"
          required
          value={draft.perlakuan}
          onChange={(event) =>
            setDraft((prev) => ({ ...prev, perlakuan: event.target.value }))
          }
          options={PERLAKUAN_OPTIONS}
        />
        <SelectDropdown
          label="Induk"
          name="indukId"
          value={draft.indukId}
          onChange={(event) =>
            setDraft((prev) => ({ ...prev, indukId: event.target.value }))
          }
          placeholder="Tanpa induk"
          options={[
            { value: "", label: "Tanpa induk" },
            ...indukOptions
              .filter((option) => option.id !== selectedId)
              .map((option) => ({
                value: option.id,
                label: `${option.kode} — ${option.nama}`,
              })),
          ]}
        />
        <div className="flex justify-end gap-2">
          <Button type="submit" loading={submitting}>
            {modalKind === "edit" ? "Simpan" : "Tambah baris"}
          </Button>
        </div>
        {formError ? <FormMessage text={formError} /> : null}
      </Form>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-semibold text-primary">Baris Laporan</h1>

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
              <p className="px-3 text-xs font-semibold text-zinc-500">Jenis</p>
              {JENIS_OPTIONS.map((option) => {
                const checked = jenisFilter.has(option.value);
                return (
                  <label
                    key={option.value}
                    className={`flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-zinc-50 ${checked ? "bg-primary/10" : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleJenisFilter(option.value)}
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
          Tambah baris
        </Button>
      </div>

      <div
        className={`flex min-h-0 flex-1 flex-col ${loading ? "opacity-60" : ""}`}
      >
        <DataGrid
          title="Data Baris Laporan"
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
          footer={
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-zinc-600">
              <div className="flex flex-wrap items-center gap-1">
                <SelectDropdown
                  label="Baris per halaman"
                  hideLabel
                  value={String(pageSize)}
                  onChange={(event) => {
                    setPageSize(Number(event.target.value));
                    setPage(1);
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
                  disabled={currentPage <= 1}
                  onClick={() => setPage(1)}
                  ariaLabel="Halaman pertama"
                >
                  <FiChevronsLeft size={16} />
                </Button>
                <Button
                  size="icon"
                  variant="secondary"
                  disabled={currentPage <= 1}
                  onClick={() => setPage(currentPage - 1)}
                  ariaLabel="Halaman sebelumnya"
                >
                  <FiChevronLeft size={16} />
                </Button>
                <span>
                  Halaman {currentPage} dari {totalPages}
                </span>
                <Button
                  size="icon"
                  variant="secondary"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage(currentPage + 1)}
                  ariaLabel="Halaman berikutnya"
                >
                  <FiChevronRight size={16} />
                </Button>
                <Button
                  size="icon"
                  variant="secondary"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage(totalPages)}
                  ariaLabel="Halaman terakhir"
                >
                  <FiChevronsRight size={16} />
                </Button>
                <Button
                  size="icon"
                  variant="secondary"
                  onClick={() => {
                    setPage(1);
                    setRefreshKey((key) => key + 1);
                  }}
                  ariaLabel="Muat ulang"
                >
                  <FiRefreshCw size={14} />
                </Button>
              </div>
              <p>
                Menampilkan {rows.length === 0 ? 0 : start + 1}–
                {start + rows.length} dari {total} data
              </p>
            </div>
          }
        >
          {rows.map((row) => (
            <tr key={row.id} className={gridRowClass}>
              {visibleColumns.map((column) => (
                <td key={column.key} className={gridCellClass}>
                  {column.key === "kode" ? (
                    <span className="font-medium">{row.kode}</span>
                  ) : column.key === "aksi" ? (
                    <ActionMenu
                      items={[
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
        title={
          modalKind === "create"
            ? "Tambah baris laporan"
            : modalKind === "edit"
              ? "Edit Baris Laporan"
              : "Hapus Baris Laporan"
        }
      >
        {modalKind === "create" || modalKind === "edit"
          ? renderBarisForm()
          : null}
        {modalKind === "delete" ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-zinc-600">
              Hapus baris laporan{" "}
              <span className="font-medium text-zinc-900">{selectedLabel}</span>?
              Pemetaan akun ke baris ini akan dikosongkan.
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
        namaFile="baris-laporan.csv"
        header={visibleColumns
          .filter((c) => c.key !== "aksi")
          .map((c) => c.label)}
        requestId={exportRequest}
        ambilHalaman={ambilHalamanEkspor}
      />
    </>
  );
}

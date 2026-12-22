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
  FiUpload,
} from "react-icons/fi";
import Button from "@/src/components/ui/Button";
import Modal from "@/src/components/ui/Modal";
import Form from "@/src/components/ui/Form";
import FormMessage from "@/src/components/ui/FormMessage";
import { TextField } from "@/src/components/ui/TextField";
import { SelectDropdown } from "@/src/components/ui/SelectDropdown";
import { DateField } from "@/src/components/ui/DateField";
import ActionMenu from "@/src/components/ui/ActionMenu";
import ImportModal from "@/src/components/ui/ImportModal";
import ExportModal from "@/src/components/ui/ExportModal";
import DataGrid, {
  gridCellClass,
  gridRowClass,
  type DataGridColumn,
} from "@/src/components/ui/DataGrid";
import { IMPORT_DEFINITIONS } from "@/src/lib/impor";
import { MESSAGES } from "@/src/lib/messages";

interface KlienOption {
  id: string;
  nama: string;
}

interface TarifRow {
  id: string;
  klienId: string | null;
  klienNama: string | null;
  jenis: string;
  berlakuDari: string;
  berlakuSampai: string | null;
  tarifPersen: string;
  parameter: unknown;
}

interface Draft {
  scope: string;
  jenis: string;
  berlakuDari: string;
  berlakuSampai: string;
  tarifPersen: string;
  parameter: unknown;
}

const EMPTY_DRAFT: Draft = {
  scope: "global",
  jenis: "pph23",
  berlakuDari: "",
  berlakuSampai: "",
  tarifPersen: "",
  parameter: null,
};

const JENIS_OPTIONS = [
  { value: "pph21_tetap", label: "PPh 21 — Pegawai Tetap" },
  { value: "pph21_tidak_tetap", label: "PPh 21 — Pegawai Tidak Tetap" },
  { value: "pph21_tenaga_ahli", label: "PPh 21 — Tenaga Ahli" },
  { value: "pph22", label: "PPh 22" },
  { value: "pph23", label: "PPh 23" },
  { value: "pph25", label: "PPh 25" },
  { value: "pph26", label: "PPh 26" },
  { value: "pph4_2_final", label: "PPh 4(2) Final" },
  { value: "final_umkm", label: "Final UMKM" },
  { value: "pph_badan", label: "PPh Badan" },
  { value: "ptkp", label: "PTKP" },
  { value: "tarif_progresif_op", label: "Tarif Progresif OP" },
];

function jenisLabel(value: string): string {
  return JENIS_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

function persenLabel(value: string): string {
  const angka = Number(value);
  return Number.isFinite(angka) ? `${angka}%` : `${value}%`;
}

type ColKey =
  | "jenis"
  | "klien"
  | "tarifPersen"
  | "berlakuDari"
  | "berlakuSampai"
  | "aksi";

const ALL_COLUMNS: (DataGridColumn & { key: ColKey; toggleable: boolean })[] = [
  { key: "jenis", label: "Jenis", sortKey: "jenis", toggleable: false },
  { key: "klien", label: "Klien", sortKey: "klien", toggleable: true },
  { key: "tarifPersen", label: "Tarif", sortKey: "tarifPersen", toggleable: true },
  {
    key: "berlakuDari",
    label: "Berlaku Dari",
    sortKey: "berlakuDari",
    toggleable: true,
  },
  {
    key: "berlakuSampai",
    label: "Berlaku Sampai",
    sortKey: "berlakuSampai",
    toggleable: true,
  },
  { key: "aksi", label: "Aksi", toggleable: false },
];

type SortKey = "jenis" | "klien" | "tarifPersen" | "berlakuDari" | "berlakuSampai";

type ModalKind = "create" | "edit" | "delete" | "import";

function cellValue(row: TarifRow, key: ColKey): string {
  switch (key) {
    case "jenis":
      return jenisLabel(row.jenis);
    case "klien":
      return row.klienNama ?? "Global";
    case "tarifPersen":
      return persenLabel(row.tarifPersen);
    case "berlakuDari":
      return row.berlakuDari;
    case "berlakuSampai":
      return row.berlakuSampai ?? "";
    case "aksi":
      return "";
  }
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function TarifList() {
  const [klienOptions, setKlienOptions] = useState<KlienOption[]>([]);
  const [klienFilter, setKlienFilter] = useState("");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [jenisFilter, setJenisFilter] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "jenis",
    dir: "asc",
  });
  const [hiddenCols, setHiddenCols] = useState<Set<ColKey>>(new Set());
  const [colOpen, setColOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [rows, setRows] = useState<TarifRow[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [modalKind, setModalKind] = useState<ModalKind | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportRequest, setExportRequest] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedLabel, setSelectedLabel] = useState("");
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const colRef = useRef<HTMLDivElement>(null);
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function loadKlien() {
      try {
        const options: KlienOption[] = [];
        let nextPage = 1;
        let pages = 1;
        while (nextPage <= pages) {
          const params = new URLSearchParams({
            sort: "nama",
            dir: "asc",
            page: String(nextPage),
            pageSize: "50",
          });
          const response = await fetch(`/api/klien?${params}`, {
            signal: controller.signal,
          });
          const data = await response.json().catch(() => null);
          if (!data?.ok) {
            break;
          }
          options.push(
            ...data.data.rows
              .filter((row: KlienOption & { aktif: boolean }) => row.aktif)
              .map((row: KlienOption) => ({ id: row.id, nama: row.nama })),
          );
          pages = data.data.totalPages;
          nextPage += 1;
        }
        if (!controller.signal.aborted) {
          setKlienOptions(options);
        }
      } catch {
        if (!controller.signal.aborted) {
          setKlienOptions([]);
        }
      }
    }
    void loadKlien();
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
        const response = await fetch(`/api/tarif?${params}`, {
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

  const visibleColumns = ALL_COLUMNS.filter((c) => !hiddenCols.has(c.key));
  const activeFilterCount = jenisFilter.size;
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;

  const klienFilterOptions = [
    { value: "", label: "Semua klien" },
    { value: "global", label: "Global" },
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
    setDraft({
      ...EMPTY_DRAFT,
      scope: UUID_RE.test(klienFilter) ? klienFilter : "global",
    });
    setFormError(null);
    setModalKind("create");
  }

  function openEdit(row: TarifRow) {
    setSelectedId(row.id);
    setDraft({
      scope: row.klienId ?? "global",
      jenis: row.jenis,
      berlakuDari: row.berlakuDari,
      berlakuSampai: row.berlakuSampai ?? "",
      tarifPersen: persenLabel(row.tarifPersen).replace("%", ""),
      parameter: row.parameter ?? null,
    });
    setFormError(null);
    setModalKind("edit");
  }

  function openDelete(row: TarifRow) {
    setSelectedId(row.id);
    setSelectedLabel(jenisLabel(row.jenis));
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
    const response = await fetch(`/api/tarif?${params}`);
    const data = await response.json().catch(() => null);
    if (!data?.ok) {
      throw new Error(data?.message ?? MESSAGES.EKSPOR_GAGAL);
    }
    return {
      total: data.data.total as number,
      baris: (data.data.rows as TarifRow[]).map((row) =>
        exportKeys.map((key) => cellValue(row, key)),
      ),
    };
  }

  async function onSubmitTarif(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSubmitting(true);
    const payload = {
      jenis: draft.jenis,
      berlakuDari: draft.berlakuDari,
      berlakuSampai: draft.berlakuSampai || null,
      tarifPersen: draft.tarifPersen.trim().replace(",", "."),
      parameter: draft.parameter,
    };
    try {
      const response = await fetch(
        selectedId ? `/api/tarif/${selectedId}` : "/api/tarif",
        {
          method: selectedId ? "PUT" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(
            selectedId
              ? payload
              : {
                  ...payload,
                  klienId: draft.scope === "global" ? null : draft.scope,
                },
          ),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setFormError(data?.message ?? MESSAGES.TARIF_INVALID_DATA);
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
    if (!selectedId) {
      return;
    }
    setDeleteError(null);
    setDeleting(true);
    try {
      const response = await fetch(`/api/tarif/${selectedId}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setDeleteError(data?.message ?? MESSAGES.TARIF_NOT_FOUND);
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

  function renderTarifForm() {
    return (
      <Form onSubmit={onSubmitTarif}>
        {modalKind === "create" ? (
          <SelectDropdown
            label="Berlaku untuk"
            name="scope"
            required
            value={draft.scope}
            onChange={(event) =>
              setDraft((prev) => ({ ...prev, scope: event.target.value }))
            }
            options={[
              { value: "global", label: "Global" },
              ...klienOptions.map((option) => ({
                value: option.id,
                label: option.nama,
              })),
            ]}
          />
        ) : null}
        <SelectDropdown
          label="Jenis"
          name="jenis"
          required
          value={draft.jenis}
          onChange={(event) =>
            setDraft((prev) => ({ ...prev, jenis: event.target.value }))
          }
          options={JENIS_OPTIONS}
        />
        <TextField
          label="Tarif (%)"
          name="tarifPersen"
          required
          maxLength={10}
          placeholder="cth 2.5"
          value={draft.tarifPersen}
          onChange={(event) =>
            setDraft((prev) => ({ ...prev, tarifPersen: event.target.value }))
          }
        />
        <DateField
          label="Berlaku dari"
          name="berlakuDari"
          required
          value={draft.berlakuDari}
          onChange={(event) =>
            setDraft((prev) => ({
              ...prev,
              berlakuDari: event.target.value,
            }))
          }
        />
        <DateField
          label="Berlaku sampai"
          name="berlakuSampai"
          value={draft.berlakuSampai}
          onChange={(event) =>
            setDraft((prev) => ({
              ...prev,
              berlakuSampai: event.target.value,
            }))
          }
        />
        <div className="flex justify-end gap-2">
          <Button type="submit" loading={submitting}>
            {modalKind === "edit" ? "Simpan" : "Tambah tarif"}
          </Button>
        </div>
        {formError ? <FormMessage text={formError} /> : null}
      </Form>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-semibold text-primary">Tarif Pajak</h1>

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
          <Button variant="secondary" onClick={() => setModalKind("import")}>
            <FiUpload size={16} />
            Import
          </Button>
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
          Tambah tarif
        </Button>
      </div>

      <div
        className={`flex min-h-0 flex-1 flex-col ${loading ? "opacity-60" : ""}`}
      >
        <DataGrid
          title="Data Tarif"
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
                  {column.key === "jenis" ? (
                    <span className="font-medium">{jenisLabel(row.jenis)}</span>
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
        open={modalKind !== null && modalKind !== "import"}
        onClose={() => setModalKind(null)}
        title={
          modalKind === "create"
            ? "Tambah tarif"
            : modalKind === "edit"
              ? "Edit tarif"
              : "Hapus tarif"
        }
      >
        {modalKind === "create" || modalKind === "edit"
          ? renderTarifForm()
          : null}
        {modalKind === "delete" ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-zinc-600">
              Hapus tarif{" "}
              <span className="font-medium text-zinc-900">{selectedLabel}</span>?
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
        namaFile="tarif-pajak.csv"
        header={visibleColumns
          .filter((c) => c.key !== "aksi")
          .map((c) => c.label)}
        requestId={exportRequest}
        ambilHalaman={ambilHalamanEkspor}
      />

      <ImportModal
        open={modalKind === "import"}
        onClose={() => setModalKind(null)}
        definition={IMPORT_DEFINITIONS.tarif}
        klienId={UUID_RE.test(klienFilter) ? klienFilter : ""}
        onSelesai={() => setRefreshKey((key) => key + 1)}
      />
    </>
  );
}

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
import ImportModal from "@/src/components/ui/ImportModal";
import ExportModal from "@/src/components/ui/ExportModal";
import Modal from "@/src/components/ui/Modal";
import { IMPORT_DEFINITIONS } from "@/src/lib/impor";
import DataGrid, {
  gridCellClass,
  gridRowClass,
  type DataGridColumn,
} from "@/src/components/ui/DataGrid";
import ActionMenu from "@/src/components/ui/ActionMenu";
import {
  TextAreaField,
  TextField,
} from "@/src/components/ui/TextField";
import Form from "@/src/components/ui/Form";
import FormMessage from "@/src/components/ui/FormMessage";
import { MESSAGES } from "@/src/lib/messages";
import { SelectDropdown } from "@/src/components/ui/SelectDropdown";
import { DateField } from "@/src/components/ui/DateField";

interface KlienRow {
  id: string;
  nama: string;
  npwp: string | null;
  jenisWp: string;
  bentukUsaha: string | null;
  industri: string | null;
  alamat: string | null;
  aktif: boolean;
}

interface PeriodeRow {
  id: string;
  nama: string;
  tanggalMulai: string;
  tanggalAkhir: string;
  status: string;
}

type ColKey =
  | "nama"
  | "jenisWp"
  | "npwp"
  | "bentukUsaha"
  | "industri"
  | "status"
  | "aksi";

const ALL_COLUMNS: (DataGridColumn & { key: ColKey; toggleable: boolean })[] = [
  { key: "nama", label: "Nama", sortKey: "nama", toggleable: false },
  { key: "jenisWp", label: "Jenis WP", sortKey: "jenisWp", toggleable: true },
  { key: "npwp", label: "NPWP", sortKey: "npwp", toggleable: true },
  {
    key: "bentukUsaha",
    label: "Bentuk Usaha",
    sortKey: "bentukUsaha",
    toggleable: true,
  },
  { key: "industri", label: "Industri", sortKey: "industri", toggleable: true },
  { key: "status", label: "Status", sortKey: "status", toggleable: true },
  { key: "aksi", label: "Aksi", toggleable: false },
];

type SortKey =
  | "nama"
  | "jenisWp"
  | "npwp"
  | "bentukUsaha"
  | "industri"
  | "status";

type ModalKind =
  | "create"
  | "detail"
  | "periode-create"
  | "edit"
  | "delete"
  | "import";

const MODAL_TITLES: Record<ModalKind, string> = {
  create: "Tambah klien",
  detail: "Periode",
  "periode-create": "Tambah periode",
  edit: "Edit Klien",
  delete: "Hapus Klien",
  import: "Import",
};

function cellValue(row: KlienRow, key: ColKey): string {
  switch (key) {
    case "nama":
      return row.nama;
    case "jenisWp":
      return row.jenisWp === "badan" ? "Badan" : "Orang Pribadi";
    case "npwp":
      return row.npwp ?? "";
    case "bentukUsaha":
      return row.bentukUsaha ?? "";
    case "industri":
      return row.industri ?? "";
    case "status":
      return row.aktif ? "Aktif" : "Nonaktif";
    case "aksi":
      return "";
  }
}

function formatTanggal(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

export default function KlienList() {
  const [modalKind, setModalKind] = useState<ModalKind | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportRequest, setExportRequest] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedNama, setSelectedNama] = useState("");
  const [selectedKlien, setSelectedKlien] = useState<KlienRow | null>(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [jenisFilter, setJenisFilter] = useState<Set<string>>(new Set());
  const [statusFilter, setStatusFilter] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "nama",
    dir: "asc",
  });
  const [hiddenCols, setHiddenCols] = useState<Set<ColKey>>(new Set());
  const [colOpen, setColOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [rows, setRows] = useState<KlienRow[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [editForm, setEditForm] = useState({
    nama: "",
    npwp: "",
    jenisWp: "badan",
    bentukUsaha: "",
    industri: "",
    alamat: "",
  });
  const [editError, setEditError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [detailKlien, setDetailKlien] = useState<KlienRow | null>(null);
  const [detailPeriods, setDetailPeriods] = useState<PeriodeRow[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailRefresh, setDetailRefresh] = useState(0);
  const [periodeError, setPeriodeError] = useState<string | null>(null);
  const [periodeSubmitting, setPeriodeSubmitting] = useState(false);
  const [periodeDraft, setPeriodeDraft] = useState({
    nama: "",
    tanggalMulai: "",
    tanggalAkhir: "",
  });
  const colRef = useRef<HTMLDivElement>(null);
  const filterRef = useRef<HTMLDivElement>(null);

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
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          q: debouncedQuery,
          sort: sort.key,
          dir: sort.dir,
          page: String(page),
          pageSize: String(pageSize),
        });
        if (jenisFilter.size > 0) {
          params.set("jenis", [...jenisFilter].join(","));
        }
        if (statusFilter.size > 0) {
          params.set("status", [...statusFilter].join(","));
        }
        const response = await fetch(`/api/klien?${params}`, {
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
    void load();
    return () => controller.abort();
  }, [
    debouncedQuery,
    jenisFilter,
    statusFilter,
    sort,
    page,
    pageSize,
    refreshKey,
  ]);

  useEffect(() => {
    if (modalKind !== "detail" || !selectedId) {
      return;
    }
    const controller = new AbortController();
    async function loadDetail() {
      setDetailLoading(true);
      try {
        const response = await fetch(`/api/klien/${selectedId}`, {
          signal: controller.signal,
        });
        const data = await response.json().catch(() => null);
        if (!response.ok || !data?.ok) {
          setModalKind(null);
          return;
        }
        setDetailKlien(data.data.klien);
        setDetailPeriods(data.data.periods);
      } catch {
        if (!controller.signal.aborted) {
          setModalKind(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setDetailLoading(false);
        }
      }
    }
    void loadDetail();
    return () => controller.abort();
  }, [modalKind, selectedId, detailRefresh]);

  const visibleColumns = ALL_COLUMNS.filter((c) => !hiddenCols.has(c.key));
  const activeFilterCount = jenisFilter.size + statusFilter.size;
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;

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

  function toggleFilter(
    setter: React.Dispatch<React.SetStateAction<Set<string>>>,
    value: string,
  ) {
    setter((prev) => {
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

  function openPeriode(row: KlienRow) {
    setSelectedId(row.id);
    setSelectedNama(row.nama);
    setDetailKlien(null);
    setDetailPeriods([]);
    setPeriodeError(null);
    setPeriodeDraft({ nama: "", tanggalMulai: "", tanggalAkhir: "" });
    setModalKind("detail");
  }

  function openEdit(row: KlienRow) {
    setSelectedId(row.id);
    setEditForm({
      nama: row.nama,
      npwp: row.npwp ?? "",
      jenisWp: row.jenisWp,
      bentukUsaha: row.bentukUsaha ?? "",
      industri: row.industri ?? "",
      alamat: row.alamat ?? "",
    });
    setEditError(null);
    setModalKind("edit");
  }

  function openStatus(row: KlienRow) {
    setSelectedId(row.id);
    setSelectedNama(row.nama);
    setSelectedKlien(row);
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
    });
    if (jenisFilter.size > 0) {
      params.set("jenis", [...jenisFilter].join(","));
    }
    if (statusFilter.size > 0) {
      params.set("status", [...statusFilter].join(","));
    }
    const response = await fetch(`/api/klien?${params}`);
    const data = await response.json().catch(() => null);
    if (!data?.ok) {
      throw new Error(data?.message ?? MESSAGES.EKSPOR_GAGAL);
    }
    return {
      total: data.data.total as number,
      baris: (data.data.rows as KlienRow[]).map((row) =>
        exportKeys.map((key) => cellValue(row, key)),
      ),
    };
  }

  async function onCreateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setCreating(true);
    const formData = new FormData(event.currentTarget);
    const payload = {
      nama: String(formData.get("nama") ?? ""),
      npwp: String(formData.get("npwp") ?? ""),
      jenisWp: String(formData.get("jenisWp") ?? ""),
      bentukUsaha: String(formData.get("bentukUsaha") ?? ""),
      industri: String(formData.get("industri") ?? ""),
      alamat: String(formData.get("alamat") ?? ""),
    };
    try {
      const response = await fetch("/api/klien", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setFormError(data?.message ?? MESSAGES.KLIEN_INVALID_DATA);
        setCreating(false);
        return;
      }
      event.currentTarget.reset();
      setCreating(false);
      setModalKind(null);
      setPage(1);
      setRefreshKey((key) => key + 1);
    } catch {
      setFormError(MESSAGES.COMMON_NETWORK_ERROR);
      setCreating(false);
    }
  }

  async function onEditSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedId) {
      return;
    }
    setEditError(null);
    setEditing(true);
    try {
      const response = await fetch(`/api/klien/${selectedId}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(editForm),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setEditError(data?.message ?? MESSAGES.KLIEN_INVALID_DATA);
        setEditing(false);
        return;
      }
      setEditing(false);
      setModalKind(null);
      setRefreshKey((key) => key + 1);
    } catch {
      setEditError(MESSAGES.COMMON_NETWORK_ERROR);
      setEditing(false);
    }
  }

  async function onConfirmStatus() {
    if (!selectedId || !selectedKlien) {
      return;
    }
    setDeleteError(null);
    setDeleting(true);
    try {
      const response = await fetch(`/api/klien/${selectedId}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          nama: selectedKlien.nama,
          npwp: selectedKlien.npwp ?? "",
          jenisWp: selectedKlien.jenisWp,
          bentukUsaha: selectedKlien.bentukUsaha ?? "",
          industri: selectedKlien.industri ?? "",
          alamat: selectedKlien.alamat ?? "",
          aktif: !selectedKlien.aktif,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setDeleteError(data?.message ?? MESSAGES.KLIEN_INVALID_DATA);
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

  async function onSubmitPeriode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedId) {
      return;
    }
    setPeriodeError(null);
    if (
      !periodeDraft.nama.trim() ||
      !periodeDraft.tanggalMulai ||
      !periodeDraft.tanggalAkhir
    ) {
      setPeriodeError(MESSAGES.PERIODE_INVALID_DATA);
      return;
    }
    setPeriodeSubmitting(true);
    try {
      const response = await fetch(`/api/klien/${selectedId}/periode`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(periodeDraft),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setPeriodeError(data?.message ?? MESSAGES.PERIODE_INVALID_DATA);
        setPeriodeSubmitting(false);
        return;
      }
      setPeriodeDraft({ nama: "", tanggalMulai: "", tanggalAkhir: "" });
      setPeriodeSubmitting(false);
      setDetailRefresh((key) => key + 1);
      setModalKind("detail");
    } catch {
      setPeriodeError(MESSAGES.COMMON_NETWORK_ERROR);
      setPeriodeSubmitting(false);
    }
  }

  return (
    <>
      <h1 className="text-2xl font-semibold text-primary">Klien</h1>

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
              <p className="px-3 text-xs font-semibold text-zinc-500">
                Jenis WP
              </p>
              {[
                { value: "badan", label: "Badan" },
                { value: "orang_pribadi", label: "Orang Pribadi" },
              ].map((option) => {
                const checked = jenisFilter.has(option.value);
                return (
                  <label
                    key={option.value}
                    className={`flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-zinc-50 ${checked ? "bg-primary/10" : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleFilter(setJenisFilter, option.value)}
                      className="accent-primary"
                    />
                    {option.label}
                  </label>
                );
              })}
              <p className="px-3 text-xs font-semibold text-zinc-500">
                Status
              </p>
              {[
                { value: "aktif", label: "Aktif" },
                { value: "nonaktif", label: "Nonaktif" },
              ].map((option) => {
                const checked = statusFilter.has(option.value);
                return (
                  <label
                    key={option.value}
                    className={`flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-zinc-50 ${checked ? "bg-primary/10" : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleFilter(setStatusFilter, option.value)}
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
            onClick={() => setModalKind("import")}
          >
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
        <Button className="shrink-0 lg:ml-auto" onClick={() => setModalKind("create")}>
          <FiPlus size={18} />
          Tambah klien
        </Button>
      </div>

      <div
        className={`flex min-h-0 flex-1 flex-col ${loading ? "opacity-60" : ""}`}
      >
        <DataGrid
          title="Data Klien"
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
                  {column.key === "nama" ? (
                    <button
                      type="button"
                      onClick={() => openPeriode(row)}
                      className="cursor-pointer font-medium hover:text-primary hover:underline"
                    >
                      {row.nama}
                    </button>
                  ) : column.key === "aksi" ? (
                    <ActionMenu
                      items={[
                        {
                          label: "Periode",
                          onClick: () => openPeriode(row),
                        },
                        { label: "Edit", onClick: () => openEdit(row) },
                        {
                          label: row.aktif ? "Nonaktifkan" : "Aktifkan",
                          onClick: () => openStatus(row),
                        },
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
          modalKind === "detail"
            ? `Periode ${selectedNama}`
            : modalKind === "delete"
              ? selectedKlien?.aktif
                ? "Nonaktifkan Klien"
                : "Aktifkan Klien"
              : modalKind
                ? MODAL_TITLES[modalKind]
                : ""
        }
      >
        {modalKind === "create" ? (
          <Form onSubmit={onCreateSubmit}>
            <TextField label="Nama klien" name="nama" required maxLength={200} />
            <TextField label="NPWP" name="npwp" maxLength={32} />
            <SelectDropdown
              label="Jenis wajib pajak"
              name="jenisWp"
              required
              defaultValue="badan"
              options={[
                { value: "badan", label: "Badan" },
                { value: "orang_pribadi", label: "Orang Pribadi" },
              ]}
            />
            <TextField
              label="Bentuk usaha"
              name="bentukUsaha"
              maxLength={80}
            />
            <TextField
              label="Industri"
              name="industri"
              maxLength={80}
            />
            <TextAreaField
              label="Alamat"
              name="alamat"
              maxLength={500}
            />
            <Button type="submit" loading={creating} className="self-end">
              Tambah klien
            </Button>
            {formError ? <FormMessage text={formError} /> : null}
          </Form>
        ) : null}

        {modalKind === "detail" ? (
          detailLoading || !detailKlien ? (
            <div className="min-h-40" />
          ) : (
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-3">
                <DataGrid
                  title="Data Periode"
                  columns={[
                    { label: "Nama" },
                    { label: "Periode" },
                    { label: "Status" },
                  ]}
                >
                  {detailPeriods.map((row) => (
                    <tr key={row.id} className={gridRowClass}>
                      <td className={`${gridCellClass} font-medium`}>
                        {row.nama}
                      </td>
                      <td className={gridCellClass}>
                        {formatTanggal(row.tanggalMulai)} s/d{" "}
                        {formatTanggal(row.tanggalAkhir)}
                      </td>
                      <td className={gridCellClass}>{row.status}</td>
                    </tr>
                  ))}
                </DataGrid>
              </div>

              <div className="flex justify-end">
                <Button
                  onClick={() => {
                    setPeriodeError(null);
                    setPeriodeDraft({
                      nama: "",
                      tanggalMulai: "",
                      tanggalAkhir: "",
                    });
                    setModalKind("periode-create");
                  }}
                >
                  Tambah periode
                </Button>
              </div>
            </div>
          )
        ) : null}

        {modalKind === "periode-create" ? (
          <Form onSubmit={onSubmitPeriode}>
            <TextField
              label="Nama periode"
              name="nama"
              required
              maxLength={120}
              placeholder="2026"
              value={periodeDraft.nama}
              onChange={(event) =>
                setPeriodeDraft((prev) => ({
                  ...prev,
                  nama: event.target.value,
                }))
              }
            />
            <DateField
              label="Tanggal mulai"
              name="tanggalMulai"
              required
              value={periodeDraft.tanggalMulai}
              onChange={(event) =>
                setPeriodeDraft((prev) => ({
                  ...prev,
                  tanggalMulai: event.target.value,
                }))
              }
            />
            <DateField
              label="Tanggal akhir"
              name="tanggalAkhir"
              required
              value={periodeDraft.tanggalAkhir}
              onChange={(event) =>
                setPeriodeDraft((prev) => ({
                  ...prev,
                  tanggalAkhir: event.target.value,
                }))
              }
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setModalKind("detail")}
              >
                Batal
              </Button>
              <Button type="submit" loading={periodeSubmitting}>
                Tambah periode
              </Button>
            </div>
            {periodeError ? <FormMessage text={periodeError} /> : null}
          </Form>
        ) : null}

        {modalKind === "edit" ? (
          <Form onSubmit={onEditSubmit}>
            <TextField
              label="Nama klien"
              name="nama"
              required
              maxLength={200}
              value={editForm.nama}
              onChange={(event) =>
                setEditForm((prev) => ({ ...prev, nama: event.target.value }))
              }
            />
            <TextField
              label="NPWP"
              name="npwp"
              maxLength={32}
              value={editForm.npwp}
              onChange={(event) =>
                setEditForm((prev) => ({ ...prev, npwp: event.target.value }))
              }
            />
            <SelectDropdown
              label="Jenis wajib pajak"
              name="jenisWp"
              required
              value={editForm.jenisWp}
              onChange={(event) =>
                setEditForm((prev) => ({
                  ...prev,
                  jenisWp: event.target.value,
                }))
              }
              options={[
                { value: "badan", label: "Badan" },
                { value: "orang_pribadi", label: "Orang Pribadi" },
              ]}
            />
            <TextField
              label="Bentuk usaha"
              name="bentukUsaha"
              maxLength={80}
              value={editForm.bentukUsaha}
              onChange={(event) =>
                setEditForm((prev) => ({
                  ...prev,
                  bentukUsaha: event.target.value,
                }))
              }
            />
            <TextField
              label="Industri"
              name="industri"
              maxLength={80}
              value={editForm.industri}
              onChange={(event) =>
                setEditForm((prev) => ({
                  ...prev,
                  industri: event.target.value,
                }))
              }
            />
            <TextAreaField
              label="Alamat"
              name="alamat"
              maxLength={500}
              value={editForm.alamat}
              onChange={(event) =>
                setEditForm((prev) => ({ ...prev, alamat: event.target.value }))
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
              <Button type="submit" loading={editing}>
                Simpan
              </Button>
            </div>
            {editError ? <FormMessage text={editError} /> : null}
          </Form>
        ) : null}

        {modalKind === "delete" ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-zinc-600">
              {selectedKlien?.aktif ? "Nonaktifkan" : "Aktifkan"} klien{" "}
              <span className="font-medium text-zinc-900">{selectedNama}</span>?
              {selectedKlien?.aktif
                ? " Datanya tetap tersimpan dan hanya berubah statusnya."
                : " Klien akan berstatus aktif kembali."}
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
              <Button
                type="button"
                loading={deleting}
                onClick={onConfirmStatus}
              >
                {selectedKlien?.aktif ? "Nonaktifkan" : "Aktifkan"}
              </Button>
            </div>
          </div>
        ) : null}

      </Modal>

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        namaFile="klien.csv"
        header={visibleColumns
          .filter((c) => c.key !== "aksi")
          .map((c) => c.label)}
        requestId={exportRequest}
        ambilHalaman={ambilHalamanEkspor}
      />

      <ImportModal
        open={modalKind === "import"}
        onClose={() => setModalKind(null)}
        definition={IMPORT_DEFINITIONS.klien}
        onSelesai={() => {
          setPage(1);
          setRefreshKey((key) => key + 1);
        }}
      />
    </>
  );
}

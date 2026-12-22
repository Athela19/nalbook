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
import { IMPORT_DEFINITIONS, parseAngkaId } from "@/src/lib/impor";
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
  | "periode-edit"
  | "periode-delete"
  | "saldo-awal"
  | "edit"
  | "delete"
  | "import";

const MODAL_TITLES: Record<ModalKind, string> = {
  create: "Tambah klien",
  detail: "Periode",
  "periode-create": "Tambah periode",
  "periode-edit": "Edit Periode",
  "periode-delete": "Hapus Periode",
  "saldo-awal": "Saldo awal",
  edit: "Edit Klien",
  delete: "Hapus Klien",
  import: "Import",
};

interface SaldoAwalRow {
  akunId: string;
  kode: string;
  nama: string;
  debet: string;
  kredit: string;
}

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
  const [selectedPeriodeId, setSelectedPeriodeId] = useState<string | null>(
    null,
  );
  const [selectedPeriodeLabel, setSelectedPeriodeLabel] = useState("");
  const [periodeDeleteError, setPeriodeDeleteError] = useState<string | null>(
    null,
  );
  const [periodeDeleting, setPeriodeDeleting] = useState(false);
  const [saldoPeriode, setSaldoPeriode] = useState<PeriodeRow | null>(null);
  const [saldoBaris, setSaldoBaris] = useState<SaldoAwalRow[]>([]);
  const [saldoError, setSaldoError] = useState<string | null>(null);
  const [saldoLoading, setSaldoLoading] = useState(false);
  const [saldoSaving, setSaldoSaving] = useState(false);
  const [periodePage, setPeriodePage] = useState(1);
  const [periodePageSize, setPeriodePageSize] = useState(10);
  const [periodeSort, setPeriodeSort] = useState<{
    key: string;
    dir: "asc" | "desc";
  }>({ key: "nama", dir: "asc" });
  const [saldoPage, setSaldoPage] = useState(1);
  const [saldoPageSize, setSaldoPageSize] = useState(10);
  const [saldoSort, setSaldoSort] = useState<{
    key: string;
    dir: "asc" | "desc";
  }>({ key: "kode", dir: "asc" });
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
    setPeriodePage(1);
    setPeriodePageSize(10);
    setPeriodeSort({ key: "nama", dir: "asc" });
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

  function openPeriodeEdit(row: PeriodeRow) {
    setSelectedPeriodeId(row.id);
    setPeriodeDraft({
      nama: row.nama,
      tanggalMulai: row.tanggalMulai,
      tanggalAkhir: row.tanggalAkhir,
    });
    setPeriodeError(null);
    setModalKind("periode-edit");
  }

  function openPeriodeDelete(row: PeriodeRow) {
    setSelectedPeriodeId(row.id);
    setSelectedPeriodeLabel(row.nama);
    setPeriodeDeleteError(null);
    setModalKind("periode-delete");
  }

  async function onSubmitPeriodeEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedId || !selectedPeriodeId) {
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
      const response = await fetch(
        `/api/klien/${selectedId}/periode/${selectedPeriodeId}`,
        {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(periodeDraft),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setPeriodeError(data?.message ?? MESSAGES.PERIODE_INVALID_DATA);
        setPeriodeSubmitting(false);
        return;
      }
      setPeriodeSubmitting(false);
      setDetailRefresh((key) => key + 1);
      setModalKind("detail");
    } catch {
      setPeriodeError(MESSAGES.COMMON_NETWORK_ERROR);
      setPeriodeSubmitting(false);
    }
  }

  function renderPeriodeForm(edit: boolean) {
    return (
      <Form onSubmit={edit ? onSubmitPeriodeEdit : onSubmitPeriode}>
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
            {edit ? "Simpan" : "Tambah periode"}
          </Button>
        </div>
        {periodeError ? <FormMessage text={periodeError} /> : null}
      </Form>
    );
  }

  async function onConfirmPeriodeDelete() {
    if (!selectedId || !selectedPeriodeId) {
      return;
    }
    setPeriodeDeleteError(null);
    setPeriodeDeleting(true);
    try {
      const response = await fetch(
        `/api/klien/${selectedId}/periode/${selectedPeriodeId}`,
        { method: "DELETE" },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setPeriodeDeleteError(data?.message ?? MESSAGES.PERIODE_NOT_FOUND);
        setPeriodeDeleting(false);
        return;
      }
      setPeriodeDeleting(false);
      setDetailRefresh((key) => key + 1);
      setModalKind("detail");
    } catch {
      setPeriodeDeleteError(MESSAGES.COMMON_NETWORK_ERROR);
      setPeriodeDeleting(false);
    }
  }

  async function openSaldoAwal(periode: PeriodeRow) {
    if (!selectedId) {
      return;
    }
    setSaldoPeriode(periode);
    setSaldoBaris([]);
    setSaldoError(null);
    setSaldoPage(1);
    setSaldoPageSize(10);
    setSaldoSort({ key: "kode", dir: "asc" });
    setModalKind("saldo-awal");
    setSaldoLoading(true);
    try {
      const response = await fetch(
        `/api/klien/${selectedId}/periode/${periode.id}/saldo-awal`,
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setSaldoError(data?.message ?? MESSAGES.SALDO_AWAL_INVALID_DATA);
        setSaldoLoading(false);
        return;
      }
      setSaldoBaris(
        (data.data.baris as {
          akunId: string;
          kode: string;
          nama: string;
          debet: string;
          kredit: string;
        }[]).map((row) => ({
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
    if (!selectedId || !saldoPeriode) {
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
        `/api/klien/${selectedId}/periode/${saldoPeriode.id}/saldo-awal`,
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
      setModalKind("detail");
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

  function toggleSort(
    current: { key: string; dir: "asc" | "desc" },
    setter: (value: { key: string; dir: "asc" | "desc" }) => void,
    resetPage: (value: number) => void,
    key: string,
  ) {
    setter(
      current.key === key
        ? { key, dir: current.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "asc" },
    );
    resetPage(1);
  }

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

  const periodeTerurut = [...detailPeriods].sort((a, b) => {
    const factor = periodeSort.dir === "asc" ? 1 : -1;
    if (periodeSort.key === "periode") {
      return factor * a.tanggalMulai.localeCompare(b.tanggalMulai);
    }
    if (periodeSort.key === "status") {
      return factor * a.status.localeCompare(b.status);
    }
    return factor * a.nama.localeCompare(b.nama);
  });
  const periodeTotalPages = Math.max(
    1,
    Math.ceil(periodeTerurut.length / periodePageSize),
  );
  const periodeCurrentPage = Math.min(periodePage, periodeTotalPages);
  const periodeStart = (periodeCurrentPage - 1) * periodePageSize;
  const periodeRows = periodeTerurut.slice(
    periodeStart,
    periodeStart + periodePageSize,
  );

  const saldoTerurut = [...saldoBaris].sort((a, b) => {
    const factor = saldoSort.dir === "asc" ? 1 : -1;
    if (saldoSort.key === "nama") {
      return factor * a.nama.localeCompare(b.nama);
    }
    if (saldoSort.key === "debet") {
      return (
        factor *
        ((parseAngkaId(a.debet) ?? 0) - (parseAngkaId(b.debet) ?? 0))
      );
    }
    if (saldoSort.key === "kredit") {
      return (
        factor *
        ((parseAngkaId(a.kredit) ?? 0) - (parseAngkaId(b.kredit) ?? 0))
      );
    }
    return factor * a.kode.localeCompare(b.kode);
  });
  const saldoTotalPages = Math.max(
    1,
    Math.ceil(saldoTerurut.length / saldoPageSize),
  );
  const saldoCurrentPage = Math.min(saldoPage, saldoTotalPages);
  const saldoStart = (saldoCurrentPage - 1) * saldoPageSize;
  const saldoRows = saldoTerurut.slice(saldoStart, saldoStart + saldoPageSize);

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
        wide={modalKind === "saldo-awal" || modalKind === "detail"}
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
                  tinggiBadan="h-auto"
                  title="Data Periode"
                  columns={[
                    { label: "Nama", sortKey: "nama" },
                    { label: "Periode", sortKey: "periode" },
                    { label: "Status", sortKey: "status" },
                    { label: "Saldo awal" },
                    { label: "Aksi" },
                  ]}
                  sort={periodeSort}
                  onSort={(key) =>
                    toggleSort(periodeSort, setPeriodeSort, setPeriodePage, key)
                  }
                  footer={gridFooter({
                    pageSize: periodePageSize,
                    setPageSize: setPeriodePageSize,
                    setPage: setPeriodePage,
                    currentPage: periodeCurrentPage,
                    totalPages: periodeTotalPages,
                    start: periodeStart,
                    count: periodeRows.length,
                    total: periodeTerurut.length,
                    onReload: () => {
                      setPeriodePage(1);
                      setDetailRefresh((key) => key + 1);
                    },
                  })}
                >
                  {periodeRows.map((row) => (
                    <tr key={row.id} className={gridRowClass}>
                      <td className={`${gridCellClass} font-medium`}>
                        {row.nama}
                      </td>
                      <td className={gridCellClass}>
                        {formatTanggal(row.tanggalMulai)} s/d{" "}
                        {formatTanggal(row.tanggalAkhir)}
                      </td>
                      <td className={gridCellClass}>{row.status}</td>
                      <td className={gridCellClass}>
                        <Button
                          variant="secondary"
                          onClick={() => void openSaldoAwal(row)}
                        >
                          Saldo awal
                        </Button>
                      </td>
                      <td className={gridCellClass}>
                        <ActionMenu
                          items={[
                            { label: "Edit", onClick: () => openPeriodeEdit(row) },
                            {
                              label: "Hapus",
                              onClick: () => openPeriodeDelete(row),
                            },
                          ]}
                        />
                      </td>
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

        {modalKind === "saldo-awal" ? (
          <div className="flex flex-col gap-4">
            {saldoLoading ? (
              <div className="min-h-40" />
            ) : (
              <DataGrid
                wide
                tinggiBadan="h-auto"
                title="Saldo Awal"
                columns={[
                  { label: "Kode", sortKey: "kode" },
                  { label: "Nama akun", sortKey: "nama" },
                  { label: "Debet", sortKey: "debet" },
                  { label: "Kredit", sortKey: "kredit" },
                ]}
                sort={saldoSort}
                onSort={(key) =>
                  toggleSort(saldoSort, setSaldoSort, setSaldoPage, key)
                }
                footer={
                  <div className="flex flex-col gap-2">
                    <p className="text-sm text-zinc-700">
                      Total debet {formatRupiah(saldoTotal.totalDebet)} · Total
                      kredit {formatRupiah(saldoTotal.totalKredit)}
                      {saldoTotal.valid &&
                      Math.round(saldoTotal.totalDebet * 100) ===
                        Math.round(saldoTotal.totalKredit * 100)
                        ? " · Seimbang"
                        : " · Belum seimbang"}
                    </p>
                    {gridFooter({
                      pageSize: saldoPageSize,
                      setPageSize: setSaldoPageSize,
                      setPage: setSaldoPage,
                      currentPage: saldoCurrentPage,
                      totalPages: saldoTotalPages,
                      start: saldoStart,
                      count: saldoRows.length,
                      total: saldoTerurut.length,
                      onReload: () => {
                        if (saldoPeriode) {
                          void openSaldoAwal(saldoPeriode);
                        }
                      },
                    })}
                  </div>
                }
              >
                {saldoRows.map((row) => (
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
              </DataGrid>
            )}
            <div className="flex justify-end">
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setModalKind("detail")}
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

        {modalKind === "periode-create" ? renderPeriodeForm(false) : null}
        {modalKind === "periode-edit" ? renderPeriodeForm(true) : null}

        {modalKind === "periode-delete" ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-zinc-600">
              Hapus periode{" "}
              <span className="font-medium text-zinc-900">
                {selectedPeriodeLabel}
              </span>
              ? Saldo awal periode ini ikut terhapus.
            </p>
            {periodeDeleteError ? (
              <FormMessage text={periodeDeleteError} />
            ) : null}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setModalKind("detail")}
              >
                Batal
              </Button>
              <Button
                type="button"
                loading={periodeDeleting}
                onClick={() => void onConfirmPeriodeDelete()}
              >
                Hapus
              </Button>
            </div>
          </div>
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

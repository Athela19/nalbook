"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiChevronsLeft,
  FiChevronsRight,
  FiColumns,
  FiCopy,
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
import { TextField } from "@/src/components/ui/TextField";
import Form from "@/src/components/ui/Form";
import FormMessage from "@/src/components/ui/FormMessage";
import { MESSAGES } from "@/src/lib/messages";
import { ambilOpsiKlien, type OpsiKlien } from "@/src/lib/opsi-klien";
import { SelectDropdown } from "@/src/components/ui/SelectDropdown";

interface AkunRow {
  id: string;
  klienId: string;
  klienNama: string | null;
  kode: string;
  nama: string;
  tipe: string;
  saldoNormal: string | null;
  indukId: string | null;
  barisNrcId: string | null;
  barisLrId: string | null;
  barisNrcPajakId: string | null;
  barisLrPajakId: string | null;
  indukKode: string | null;
  indukNama: string | null;
  aktif: boolean;
}

interface Draft {
  klienId: string;
  kode: string;
  nama: string;
  tipe: string;
  saldoNormal: string;
  indukId: string;
  barisNrcId: string;
  barisLrId: string;
  barisNrcPajakId: string;
  barisLrPajakId: string;
  aktif: string;
}

const EMPTY_DRAFT: Draft = {
  klienId: "",
  kode: "",
  nama: "",
  tipe: "aset",
  saldoNormal: "",
  indukId: "",
  barisNrcId: "",
  barisLrId: "",
  barisNrcPajakId: "",
  barisLrPajakId: "",
  aktif: "aktif",
};

interface BarisOption {
  id: string;
  klienId: string;
  jenis: string;
  kode: string;
  nama: string;
}

const TIPE_OPTIONS = [
  { value: "aset", label: "Aset" },
  { value: "hutang", label: "Hutang" },
  { value: "modal", label: "Modal" },
  { value: "pendapatan", label: "Pendapatan" },
  { value: "hpp", label: "HPP" },
  { value: "biaya", label: "Biaya" },
  { value: "grup", label: "Grup" },
  { value: "ikhtisar", label: "Ikhtisar" },
];

function tipeLabel(value: string): string {
  return TIPE_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

type ColKey =
  | "kode"
  | "nama"
  | "klien"
  | "tipe"
  | "saldoNormal"
  | "induk"
  | "status"
  | "aksi";

const ALL_COLUMNS: (DataGridColumn & { key: ColKey; toggleable: boolean })[] = [
  { key: "kode", label: "Kode", sortKey: "kode", toggleable: false },
  { key: "nama", label: "Nama", sortKey: "nama", toggleable: true },
  { key: "klien", label: "Klien", sortKey: "klien", toggleable: true },
  { key: "tipe", label: "Tipe", sortKey: "tipe", toggleable: true },
  {
    key: "saldoNormal",
    label: "Saldo Normal",
    sortKey: "saldoNormal",
    toggleable: true,
  },
  { key: "induk", label: "Induk", toggleable: true },
  { key: "status", label: "Status", sortKey: "status", toggleable: true },
  { key: "aksi", label: "Aksi", toggleable: false },
];

type SortKey = "kode" | "nama" | "klien" | "tipe" | "saldoNormal" | "status";

type ModalKind = "create" | "edit" | "delete" | "import";

const MODAL_TITLES: Record<ModalKind, string> = {
  create: "Tambah akun",
  edit: "Edit Akun",
  delete: "Hapus Akun",
  import: "Import",
};

function cellValue(row: AkunRow, key: ColKey): string {
  switch (key) {
    case "kode":
      return row.kode;
    case "nama":
      return row.nama;
    case "klien":
      return row.klienNama ?? "";
    case "tipe":
      return tipeLabel(row.tipe);
    case "saldoNormal":
      return row.saldoNormal ?? "";
    case "induk":
      return row.indukKode ?? "";
    case "status":
      return row.aktif ? "Aktif" : "Nonaktif";
    case "aksi":
      return "";
  }
}

export default function CoaList() {
  const [klienOptions, setKlienOptions] = useState<OpsiKlien[]>([]);
  const [klienId, setKlienId] = useState("");
  const [indukOptions, setIndukOptions] = useState<
    { id: string; kode: string; nama: string }[]
  >([]);
  const [barisOptions, setBarisOptions] = useState<BarisOption[]>([]);
  const [templating, setTemplating] = useState(false);
  const [modalKind, setModalKind] = useState<ModalKind | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportRequest, setExportRequest] = useState(0);
  const [templatingGarmen, setTemplatingGarmen] = useState(false);
  const [templateGarmenError, setTemplateGarmenError] = useState<
    string | null
  >(null);
  const [selectedAkunId, setSelectedAkunId] = useState<string | null>(null);
  const [rowKlienId, setRowKlienId] = useState("");
  const [selectedLabel, setSelectedLabel] = useState("");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [tipeFilter, setTipeFilter] = useState<Set<string>>(new Set());
  const [statusFilter, setStatusFilter] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "kode",
    dir: "asc",
  });
  const [hiddenCols, setHiddenCols] = useState<Set<ColKey>>(new Set());
  const [colOpen, setColOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [rows, setRows] = useState<AkunRow[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [formStep, setFormStep] = useState<1 | 2>(1);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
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
        });
        if (klienId) {
          params.set("klienId", klienId);
        }
        if (tipeFilter.size > 0) {
          params.set("tipe", [...tipeFilter].join(","));
        }
        if (statusFilter.size > 0) {
          params.set("status", [...statusFilter].join(","));
        }
        const response = await fetch(`/api/akun?${params}`, {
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
    klienId,
    debouncedQuery,
    tipeFilter,
    statusFilter,
    sort,
    page,
    pageSize,
    refreshKey,
  ]);

  const formKlienId = modalKind === "edit" ? rowKlienId : draft.klienId;

  useEffect(() => {
    if (!formKlienId) {
      return;
    }
    const controller = new AbortController();
    async function loadIndukOptions() {
      try {
        const options: { id: string; kode: string; nama: string }[] = [];
        let nextPage = 1;
        let pages = 1;
        while (nextPage <= pages) {
          const params = new URLSearchParams({
            sort: "kode",
            dir: "asc",
            page: String(nextPage),
            pageSize: "50",
          });
          params.set("klienId", formKlienId);
          const response = await fetch(`/api/akun?${params}`, {
            signal: controller.signal,
          });
          const data = await response.json().catch(() => null);
          if (!data?.ok) {
            break;
          }
          options.push(
            ...data.data.rows.map(
              (row: { id: string; kode: string; nama: string }) => ({
                id: row.id,
                kode: row.kode,
                nama: row.nama,
              }),
            ),
          );
          pages = data.data.totalPages;
          nextPage += 1;
        }
        if (!controller.signal.aborted) {
          setIndukOptions(options);
        }
      } catch {
        if (!controller.signal.aborted) {
          setIndukOptions([]);
        }
      }
    }
    void loadIndukOptions();
    return () => controller.abort();
  }, [formKlienId, modalKind, refreshKey]);

  useEffect(() => {
    if (!formKlienId) {
      return;
    }
    const controller = new AbortController();
    async function loadBarisOptions() {
      try {
        const response = await fetch(
          `/api/klien/${formKlienId}/baris-laporan`,
          { signal: controller.signal },
        );
        const data = await response.json().catch(() => null);
        if (!controller.signal.aborted) {
          setBarisOptions(data?.ok ? (data.data.baris as BarisOption[]) : []);
        }
      } catch {
        if (!controller.signal.aborted) {
          setBarisOptions([]);
        }
      }
    }
    void loadBarisOptions();
    return () => controller.abort();
  }, [formKlienId, modalKind, refreshKey]);

  function opsiBaris(jenis: string) {
    return [
      { value: "", label: "Tidak dipetakan" },
      ...barisOptions
        .filter(
          (option) =>
            option.jenis === jenis && option.klienId === formKlienId,
        )
        .map((option) => ({
          value: option.id,
          label: `${option.kode} — ${option.nama}`,
        })),
    ];
  }

  async function onSalinTemplateGarmen() {
    setTemplateGarmenError(null);
    if (!klienId) {
      setTemplateGarmenError(MESSAGES.KLIEN_NOT_FOUND);
      return;
    }
    setTemplatingGarmen(true);
    try {
      const response = await fetch(`/api/klien/${klienId}/akun/template`, {
        method: "POST",
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setTemplateGarmenError(data?.message ?? MESSAGES.AKUN_INVALID_DATA);
        return;
      }
      setPage(1);
      setRefreshKey((key) => key + 1);
    } catch {
      setTemplateGarmenError(MESSAGES.COMMON_NETWORK_ERROR);
    } finally {
      setTemplatingGarmen(false);
    }
  }

  async function salinTemplateBaris() {
    if (!formKlienId) {
      return;
    }
    setTemplating(true);
    try {
      const response = await fetch(
        `/api/klien/${formKlienId}/baris-laporan/template`,
        { method: "POST" },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setFormError(data?.message ?? MESSAGES.BARIS_LAPORAN_INVALID_DATA);
        setTemplating(false);
        return;
      }
      const listResponse = await fetch(
        `/api/klien/${formKlienId}/baris-laporan`,
      );
      const listData = await listResponse.json().catch(() => null);
      if (listData?.ok) {
        setBarisOptions(listData.data.baris as BarisOption[]);
      }
      setTemplating(false);
    } catch {
      setFormError(MESSAGES.COMMON_NETWORK_ERROR);
      setTemplating(false);
    }
  }

  const visibleColumns = ALL_COLUMNS.filter((c) => !hiddenCols.has(c.key));
  const activeFilterCount = tipeFilter.size + statusFilter.size;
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

  function openCreate() {
    setSelectedAkunId(null);
    setDraft({ ...EMPTY_DRAFT, klienId });
    setFormStep(1);
    setFormError(null);
    setModalKind("create");
  }

  function openEdit(row: AkunRow) {
    setSelectedAkunId(row.id);
    setRowKlienId(row.klienId);
    setDraft({
      klienId: row.klienId,
      kode: row.kode,
      nama: row.nama,
      tipe: row.tipe,
      saldoNormal: row.saldoNormal ?? "",
      indukId: row.indukId ?? "",
      barisNrcId: row.barisNrcId ?? "",
      barisLrId: row.barisLrId ?? "",
      barisNrcPajakId: row.barisNrcPajakId ?? "",
      barisLrPajakId: row.barisLrPajakId ?? "",
      aktif: row.aktif ? "aktif" : "nonaktif",
    });
    setFormStep(1);
    setFormError(null);
    setModalKind("edit");
  }

  function openDelete(row: AkunRow) {
    setSelectedAkunId(row.id);
    setRowKlienId(row.klienId);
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
    });
    if (tipeFilter.size > 0) {
      params.set("tipe", [...tipeFilter].join(","));
    }
    if (klienId) {
      params.set("klienId", klienId);
    }
    if (statusFilter.size > 0) {
      params.set("status", [...statusFilter].join(","));
    }
    const response = await fetch(`/api/akun?${params}`);
    const data = await response.json().catch(() => null);
    if (!data?.ok) {
      throw new Error(data?.message ?? MESSAGES.EKSPOR_GAGAL);
    }
    return {
      total: data.data.total as number,
      baris: (data.data.rows as AkunRow[]).map((row) =>
        exportKeys.map((key) => cellValue(row, key)),
      ),
    };
  }

  async function onSubmitAkun(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const targetKlienId = selectedAkunId ? rowKlienId : draft.klienId;
    setFormError(null);
    if (!targetKlienId) {
      setFormError(MESSAGES.KLIEN_NOT_FOUND);
      return;
    }
    setSubmitting(true);
    const payload = {
      kode: draft.kode,
      nama: draft.nama,
      tipe: draft.tipe,
      saldoNormal: draft.saldoNormal || null,
      indukId: draft.indukId || null,
      barisNrcId: draft.barisNrcId || null,
      barisLrId: draft.barisLrId || null,
      barisNrcPajakId: draft.barisNrcPajakId || null,
      barisLrPajakId: draft.barisLrPajakId || null,
      aktif: draft.aktif === "aktif",
    };
    try {
      const response = await fetch(
        selectedAkunId
          ? `/api/klien/${targetKlienId}/akun/${selectedAkunId}`
          : `/api/klien/${targetKlienId}/akun`,
        {
          method: selectedAkunId ? "PUT" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setFormError(data?.message ?? MESSAGES.AKUN_INVALID_DATA);
        setSubmitting(false);
        return;
      }
      setSubmitting(false);
      setModalKind(null);
      if (!selectedAkunId) {
        setPage(1);
      }
      setRefreshKey((key) => key + 1);
    } catch {
      setFormError(MESSAGES.COMMON_NETWORK_ERROR);
      setSubmitting(false);
    }
  }

  async function onConfirmDelete() {
    if (!rowKlienId || !selectedAkunId) {
      return;
    }
    setDeleteError(null);
    setDeleting(true);
    try {
      const response = await fetch(
        `/api/klien/${rowKlienId}/akun/${selectedAkunId}`,
        { method: "DELETE" },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setDeleteError(data?.message ?? MESSAGES.AKUN_NOT_FOUND);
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

  function lanjutKeStep2() {
    if (
      !formKlienId ||
      !draft.kode.trim() ||
      !draft.nama.trim() ||
      !draft.tipe ||
      (draft.tipe !== "grup" && !draft.saldoNormal)
    ) {
      setFormError(MESSAGES.AKUN_INVALID_DATA);
      return;
    }
    setFormError(null);
    setFormStep(2);
  }

  function renderAkunForm() {
    return (
      <Form onSubmit={onSubmitAkun}>
        {formStep === 1 ? (
          <>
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
        <TextField
          label="Kode akun"
          name="kode"
          required
          maxLength={32}
          value={draft.kode}
          onChange={(event) =>
            setDraft((prev) => ({ ...prev, kode: event.target.value }))
          }
        />
        <TextField
          label="Nama akun"
          name="nama"
          required
          maxLength={200}
          value={draft.nama}
          onChange={(event) =>
            setDraft((prev) => ({ ...prev, nama: event.target.value }))
          }
        />
        <SelectDropdown
          label="Tipe"
          name="tipe"
          required
          value={draft.tipe}
          onChange={(event) =>
            setDraft((prev) => ({ ...prev, tipe: event.target.value }))
          }
          options={TIPE_OPTIONS}
        />
        <SelectDropdown
          label="Saldo normal"
          name="saldoNormal"
          value={draft.saldoNormal}
          onChange={(event) =>
            setDraft((prev) => ({ ...prev, saldoNormal: event.target.value }))
          }
          placeholder="Tanpa saldo normal"
          options={[
            { value: "", label: "Tanpa saldo normal" },
            { value: "debet", label: "Debet" },
            { value: "kredit", label: "Kredit" },
          ]}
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
              .filter((option) => option.id !== selectedAkunId)
              .map((option) => ({
                value: option.id,
                label: `${option.kode} — ${option.nama}`,
              })),
          ]}
        />
          </>
        ) : null}
        {formStep === 2 ? (
          <>
        <SelectDropdown
          label="Baris NRC"
          name="barisNrcId"
          value={draft.barisNrcId}
          onChange={(event) =>
            setDraft((prev) => ({ ...prev, barisNrcId: event.target.value }))
          }
          options={opsiBaris("nrc")}
        />
        <SelectDropdown
          label="Baris LR"
          name="barisLrId"
          value={draft.barisLrId}
          onChange={(event) =>
            setDraft((prev) => ({ ...prev, barisLrId: event.target.value }))
          }
          options={opsiBaris("lr")}
        />
        <SelectDropdown
          label="Baris NRC Pajak"
          name="barisNrcPajakId"
          value={draft.barisNrcPajakId}
          onChange={(event) =>
            setDraft((prev) => ({
              ...prev,
              barisNrcPajakId: event.target.value,
            }))
          }
          options={opsiBaris("nrc_pajak")}
        />
        <SelectDropdown
          label="Baris LR Pajak"
          name="barisLrPajakId"
          value={draft.barisLrPajakId}
          onChange={(event) =>
            setDraft((prev) => ({
              ...prev,
              barisLrPajakId: event.target.value,
            }))
          }
          options={opsiBaris("lr_pajak")}
        />
        <SelectDropdown
          label="Status"
          name="aktif"
          required
          value={draft.aktif}
          onChange={(event) =>
            setDraft((prev) => ({ ...prev, aktif: event.target.value }))
          }
          options={[
            { value: "aktif", label: "Aktif" },
            { value: "nonaktif", label: "Nonaktif" },
          ]}
        />
          </>
        ) : null}
        {formStep === 1 ? (
          <div key="langkah-1" className="flex justify-end gap-2">
            <Button type="button" onClick={lanjutKeStep2}>
              Lanjut
            </Button>
          </div>
        ) : (
          <div key="langkah-2" className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setFormError(null);
                setFormStep(1);
              }}
            >
              Kembali
            </Button>
            {formKlienId &&
            !barisOptions.some((option) => option.klienId === formKlienId) ? (
              <Button
                type="button"
                variant="secondary"
                loading={templating}
                onClick={() => void salinTemplateBaris()}
              >
                Salin template baris laporan
              </Button>
            ) : null}
            <Button type="submit" loading={submitting}>
              {modalKind === "edit" ? "Simpan" : "Tambah akun"}
            </Button>
          </div>
        )}
        {formError ? <FormMessage text={formError} /> : null}
      </Form>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-semibold text-primary">COA</h1>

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
            value={klienId}
            onChange={(event) => {
              setKlienId(event.target.value);
              setPage(1);
            }}
            placeholder="Semua klien"
            options={[
              { value: "", label: "Semua klien" },
              ...klienOptions.map((option) => ({
                value: option.id,
                label: option.nama,
              })),
            ]}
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
              <p className="px-3 text-xs font-semibold text-zinc-500">Tipe</p>
              {TIPE_OPTIONS.map((option) => {
                const checked = tipeFilter.has(option.value);
                return (
                  <label
                    key={option.value}
                    className={`flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-zinc-50 ${checked ? "bg-primary/10" : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleFilter(setTipeFilter, option.value)}
                      className="accent-primary"
                    />
                    {option.label}
                  </label>
                );
              })}
              <p className="px-3 text-xs font-semibold text-zinc-500">Status</p>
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
          <Button
            variant="secondary"
            loading={templatingGarmen}
            onClick={() => void onSalinTemplateGarmen()}
          >
            <FiCopy size={16} />
            Template Garmen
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
          Tambah akun
        </Button>
      </div>

      {templateGarmenError ? (
        <FormMessage text={templateGarmenError} />
      ) : null}

      <div
        className={`flex min-h-0 flex-1 flex-col ${loading ? "opacity-60" : ""}`}
      >
        <DataGrid
          title="Data Akun"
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
        open={modalKind !== null && modalKind !== "import"}
        onClose={() => setModalKind(null)}
        title={modalKind ? MODAL_TITLES[modalKind] : ""}
      >
        {modalKind === "create" || modalKind === "edit"
          ? renderAkunForm()
          : null}

        {modalKind === "delete" ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-zinc-600">
              Hapus akun{" "}
              <span className="font-medium text-zinc-900">{selectedLabel}</span>?
              Akun anak akan kehilangan induknya.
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
        namaFile="coa.csv"
        header={visibleColumns
          .filter((c) => c.key !== "aksi")
          .map((c) => c.label)}
        requestId={exportRequest}
        ambilHalaman={ambilHalamanEkspor}
      />

      <ImportModal
        open={modalKind === "import"}
        onClose={() => setModalKind(null)}
        definition={IMPORT_DEFINITIONS.akun}
        klienId={klienId}
        onSelesai={() => setRefreshKey((key) => key + 1)}
      />
    </>
  );
}

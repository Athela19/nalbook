"use client";

import { useRef, useState } from "react";
import {
  FiAlertCircle,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiChevronsLeft,
  FiChevronsRight,
  FiDownload,
  FiRefreshCw,
  FiUpload,
} from "react-icons/fi";
import Button from "@/src/components/ui/Button";
import DataGrid, { gridCellClass, gridRowClass } from "@/src/components/ui/DataGrid";
import FormMessage from "@/src/components/ui/FormMessage";
import { SelectDropdown } from "@/src/components/ui/SelectDropdown";
import Modal from "@/src/components/ui/Modal";
import { MESSAGES, type MessageKey } from "@/src/lib/messages";
import {
  labelHeaderImport,
  petakanBaris,
  ukuranChunkImpor,
  type HasilPetakan,
  type ImportDefinition,
} from "@/src/lib/impor";

type Step = "format" | "preview";

interface ImportModalProps {
  open: boolean;
  onClose: () => void;
  definition: ImportDefinition;
  klienId?: string;
  onSelesai: () => void;
}

export default function ImportModal({
  open,
  onClose,
  definition,
  klienId = "",
  onSelesai,
}: ImportModalProps) {
  const [step, setStep] = useState<Step>("format");
  const [namaFile, setNamaFile] = useState("");
  const [hasil, setHasil] = useState<HasilPetakan | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [sent, setSent] = useState(0);
  const [resultError, setResultError] = useState<string | null>(null);
  const [sukses, setSukses] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [previewPage, setPreviewPage] = useState(1);
  const [previewPageSize, setPreviewPageSize] = useState(10);
  const fileRef = useRef<HTMLInputElement>(null);

  const [prevOpen, setPrevOpen] = useState(open);
  if (prevOpen !== open) {
    setPrevOpen(open);
    if (open) {
      setStep("format");
      setNamaFile("");
      setHasil(null);
      setFileError(null);
      setSent(0);
      setResultError(null);
      setSukses(false);
      setProcessing(false);
      setPreviewPage(1);
      setPreviewPageSize(10);
    }
  }

  const totalBaris = hasil?.baris.length ?? 0;
  const previewTotalPages = Math.max(1, Math.ceil(totalBaris / previewPageSize));
  const previewCurrentPage = Math.min(previewPage, previewTotalPages);
  const previewStart = (previewCurrentPage - 1) * previewPageSize;
  const previewRows = hasil
    ? hasil.baris.slice(previewStart, previewStart + previewPageSize)
    : [];

  function downloadTemplate() {
    const link = document.createElement("a");
    link.href = `/api/impor/${definition.jenis}/template`;
    link.download = `template-${definition.jenis}.xlsx`;
    link.click();
  }

  async function handleFile(file: File | undefined) {
    if (!file) {
      return;
    }
    setFileError(null);
    try {
      const XLSX = await import("xlsx");
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) {
        setFileError(MESSAGES.IMPOR_DATA_INVALID);
        return;
      }
      const sheet = workbook.Sheets[sheetName];
      const mentah = XLSX.utils.sheet_to_json(sheet, {
        header: 1,
        defval: null,
        raw: true,
      }) as unknown[][];
      const mapped = petakanBaris(mentah, definition.kolom);
      setNamaFile(file.name);
      setHasil(mapped);
      setPreviewPage(1);
      setStep("preview");
    } catch {
      setFileError(MESSAGES.IMPOR_DATA_INVALID);
    }
  }

  function pesanImpor(key: MessageKey, params: Record<string, string>): string {
    let text: string = MESSAGES[key];
    for (const [k, v] of Object.entries(params)) {
      text = text.replaceAll(`{{${k}}}`, v);
    }
    return text;
  }

  async function postAksi(
    aksi: string,
    payload: Record<string, unknown>,
  ): Promise<{
    ok: boolean;
    data: { batchId?: string } | null;
    message?: string;
  }> {
    const response = await fetch(`/api/impor/${definition.jenis}/${aksi}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await response.json().catch(() => null)) as {
      ok?: boolean;
      data?: { batchId?: string };
      message?: string;
    } | null;
    return {
      ok: response.ok && data?.ok === true,
      data: data?.data ?? null,
      message: data?.message,
    };
  }

  async function rollback(batchId: string): Promise<boolean> {
    try {
      const result = await postAksi("abort", { batchId });
      return result.ok;
    } catch {
      return false;
    }
  }

  async function mulaiImport() {
    if (!hasil || hasil.baris.length === 0) {
      return;
    }
    setProcessing(true);
    setSent(0);
    setResultError(null);
    setSukses(false);
    let batchId: string | null = null;
    try {
      const started = await postAksi("start", {
        klienId: definition.butuhKlien ? klienId : undefined,
        namaFile,
        total: hasil.baris.length,
      });
      if (!started.ok || !started.data?.batchId) {
        setResultError(started.message ?? MESSAGES.IMPOR_DATA_INVALID);
        setProcessing(false);
        return;
      }
      batchId = started.data.batchId as string;
      const chunkSize = ukuranChunkImpor(hasil.baris.length);
      for (let i = 0; i < hasil.baris.length; i += chunkSize) {
        const rows = hasil.baris.slice(i, i + chunkSize);
        const chunked = await postAksi("chunk", { batchId, rows });
        if (!chunked.ok) {
          const rolled = await rollback(batchId);
          setResultError(
            rolled
              ? (chunked.message ?? MESSAGES.IMPOR_DATA_INVALID)
              : MESSAGES.IMPOR_ROLLBACK_FAILED,
          );
          setProcessing(false);
          return;
        }
        setSent(i + rows.length);
      }
      const completed = await postAksi("complete", { batchId });
      if (!completed.ok) {
        const rolled = await rollback(batchId);
        setResultError(
          rolled
            ? (completed.message ?? MESSAGES.IMPOR_DATA_INVALID)
            : MESSAGES.IMPOR_ROLLBACK_FAILED,
        );
        setProcessing(false);
        return;
      }
      setSukses(true);
      setProcessing(false);
    } catch {
      if (batchId) {
        const rolled = await rollback(batchId);
        setResultError(
          rolled ? MESSAGES.COMMON_NETWORK_ERROR : MESSAGES.IMPOR_ROLLBACK_FAILED,
        );
      } else {
        setResultError(MESSAGES.COMMON_NETWORK_ERROR);
      }
      setProcessing(false);
    }
  }

  function tutup() {
    if (processing) {
      return;
    }
    const wasSukses = sukses;
    setSukses(false);
    setResultError(null);
    setProcessing(false);
    if (wasSukses) {
      onSelesai();
    }
    onClose();
  }

  const missingContext = definition.butuhKlien && !klienId;
  const showOutcome = open && (processing || sukses || resultError !== null);

  return (
    <>
    <Modal open={open} onClose={tutup} title={definition.judul} wide>
      {missingContext ? (
        <div className="flex flex-col gap-4">
          <FormMessage text={MESSAGES.KLIEN_NOT_FOUND} />
          <div className="flex justify-end">
            <Button variant="secondary" onClick={tutup}>
              Tutup
            </Button>
          </div>
        </div>
      ) : step === "format" ? (
        <div className="flex flex-col gap-4">
          <div
            className="flex flex-col items-center gap-3 border border-dashed border-zinc-300 p-6"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              void handleFile(event.dataTransfer.files[0]);
            }}
          >
            <FiUpload size={28} className="text-primary" />
            <p className="text-sm text-zinc-600">Letakkan file di sini atau pilih file</p>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(event) => {
                void handleFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
            <Button onClick={() => fileRef.current?.click()}>
              Pilih file
            </Button>
            <p className="text-xs text-zinc-500">Kolom bertanda * wajib diisi.</p>
          </div>
          {fileError ? <FormMessage text={fileError} /> : null}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={downloadTemplate}>
              <FiDownload size={16} />
              Unduh format
            </Button>
            <Button variant="secondary" onClick={tutup}>
              Batal
            </Button>
          </div>
        </div>
      ) : step === "preview" && hasil ? (
        <div className="flex flex-col gap-4">
          {hasil.kolomHilang.length > 0 ? (
            <FormMessage
              text={pesanImpor("IMPOR_KOLOM_HILANG", { kolom: hasil.kolomHilang.join(", ") })}
            />
          ) : null}
          {hasil.errors.length > 0 ? (
            <div className="flex max-h-32 flex-col gap-1 overflow-y-auto text-sm text-zinc-600">
              {hasil.errors.slice(0, 20).map((error) => (
                <p key={error}>{error}</p>
              ))}
              {hasil.errors.length > 20 ? <p>…dan lainnya</p> : null}
            </div>
          ) : null}
          {totalBaris > 0 ? (
            <DataGrid
              wide
              columns={definition.kolom.map((column) => ({
                label: labelHeaderImport(column),
              }))}
              footer={
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-zinc-600">
                  <div className="flex flex-wrap items-center gap-1">
                    <SelectDropdown
                      label="Baris per halaman"
                      hideLabel
                      value={String(previewPageSize)}
                      onChange={(event) => {
                        setPreviewPageSize(Number(event.target.value));
                        setPreviewPage(1);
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
                      disabled={previewCurrentPage <= 1}
                      onClick={() => setPreviewPage(1)}
                      ariaLabel="Halaman pertama"
                    >
                      <FiChevronsLeft size={16} />
                    </Button>
                    <Button
                      size="icon"
                      variant="secondary"
                      disabled={previewCurrentPage <= 1}
                      onClick={() => setPreviewPage(previewCurrentPage - 1)}
                      ariaLabel="Halaman sebelumnya"
                    >
                      <FiChevronLeft size={16} />
                    </Button>
                    <span>
                      Halaman {previewCurrentPage} dari {previewTotalPages}
                    </span>
                    <Button
                      size="icon"
                      variant="secondary"
                      disabled={previewCurrentPage >= previewTotalPages}
                      onClick={() => setPreviewPage(previewCurrentPage + 1)}
                      ariaLabel="Halaman berikutnya"
                    >
                      <FiChevronRight size={16} />
                    </Button>
                    <Button
                      size="icon"
                      variant="secondary"
                      disabled={previewCurrentPage >= previewTotalPages}
                      onClick={() => setPreviewPage(previewTotalPages)}
                      ariaLabel="Halaman terakhir"
                    >
                      <FiChevronsRight size={16} />
                    </Button>
                    <Button
                      size="icon"
                      variant="secondary"
                      onClick={() => setPreviewPage(1)}
                      ariaLabel="Muat ulang"
                    >
                      <FiRefreshCw size={14} />
                    </Button>
                  </div>
                  <p>
                    Menampilkan {totalBaris === 0 ? 0 : previewStart + 1}–
                    {previewStart + previewRows.length} dari {totalBaris} data
                  </p>
                </div>
              }
            >
              {previewRows.map((row, index) => (
                <tr key={index} className={gridRowClass}>
                  {definition.kolom.map((column) => (
                    <td key={column.key} className={gridCellClass}>
                      {row[column.key] ?? ""}
                    </td>
                  ))}
                </tr>
              ))}
            </DataGrid>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setStep("format");
                setHasil(null);
                setNamaFile("");
              }}
            >
              Kembali
            </Button>
            <Button
              disabled={
                totalBaris === 0 ||
                hasil.errors.length > 0 ||
                hasil.kolomHilang.length > 0
              }
              onClick={() => void mulaiImport()}
            >
              Mulai import
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>

    <Modal
      open={showOutcome}
      onClose={tutup}
      title={processing ? "Memproses import" : sukses ? "Import berhasil" : "Import gagal"}
    >
      <div className="flex flex-col gap-4">
        {processing ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-zinc-700">
              Mengimpor {sent} dari {totalBaris} baris…
            </p>
            <div className="h-2 w-full bg-zinc-200">
              <div
                className="h-2 bg-primary transition-all"
                style={{
                  width: `${totalBaris > 0 ? Math.round((sent / totalBaris) * 100) : 0}%`,
                }}
              />
            </div>
          </div>
        ) : resultError ? (
          <div role="alert" className="flex items-start gap-3">
            <FiAlertCircle size={20} className="mt-0.5 shrink-0 text-primary" />
            <p className="text-sm text-zinc-700">{resultError}</p>
          </div>
        ) : (
          <div role="status" className="flex items-start gap-3">
            <FiCheckCircle size={20} className="mt-0.5 shrink-0 text-primary" />
            <p className="text-sm text-zinc-700">
              Import berhasil. {totalBaris} baris berhasil dimasukkan.
            </p>
          </div>
        )}
        {!processing ? (
          <div className="flex justify-end">
            <Button onClick={tutup}>Selesai</Button>
          </div>
        ) : null}
      </div>
    </Modal>
    </>
  );
}

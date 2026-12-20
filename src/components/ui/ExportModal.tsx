"use client";

import { useEffect, useRef, useState } from "react";
import { FiAlertCircle, FiCheckCircle } from "react-icons/fi";
import Button from "@/src/components/ui/Button";
import Modal from "@/src/components/ui/Modal";
import { unduhCsv, ukuranChunkEkspor } from "@/src/lib/ekspor";
import { MESSAGES } from "@/src/lib/messages";

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  namaFile: string;
  header: string[];
  requestId: number;
  ambilHalaman: (
    halaman: number,
    ukuran: number,
  ) => Promise<{ baris: string[][]; total: number }>;
}

export default function ExportModal({
  open,
  onClose,
  namaFile,
  header,
  requestId,
  ambilHalaman,
}: ExportModalProps) {
  const [terambil, setTerambil] = useState(0);
  const [totalBaris, setTotalBaris] = useState(0);
  const [resultError, setResultError] = useState<string | null>(null);
  const [sukses, setSukses] = useState(false);
  const [processing, setProcessing] = useState(false);
  const berjalanUntuk = useRef(-1);

  const [prevOpen, setPrevOpen] = useState(open);
  if (prevOpen !== open) {
    setPrevOpen(open);
    if (open) {
      setTerambil(0);
      setTotalBaris(0);
      setResultError(null);
      setSukses(false);
      setProcessing(false);
    }
  }

  useEffect(() => {
    if (!open || berjalanUntuk.current === requestId) {
      return;
    }
    berjalanUntuk.current = requestId;
    async function mulai() {
      setProcessing(true);
      setTerambil(0);
      setTotalBaris(0);
      setResultError(null);
      setSukses(false);
      try {
        const probe = await ambilHalaman(1, 1);
        const total = probe.total;
        setTotalBaris(total);
        const semua: string[][] = [];
        if (total > 0) {
          const ukuranChunk = ukuranChunkEkspor(total);
          let halaman = 1;
          while (semua.length < total) {
            const hasil = await ambilHalaman(halaman, ukuranChunk);
            if (hasil.baris.length === 0) {
              throw new Error(MESSAGES.EKSPOR_GAGAL);
            }
            semua.push(...hasil.baris);
            setTerambil(semua.length);
            halaman += 1;
          }
        }
        unduhCsv(namaFile, header, semua);
        setSukses(true);
      } catch (error) {
        setResultError(
          error instanceof Error ? error.message : MESSAGES.EKSPOR_GAGAL,
        );
      } finally {
        setProcessing(false);
      }
    }
    void mulai();
  }, [open, requestId, ambilHalaman, header, namaFile]);

  function tutup() {
    if (processing) {
      return;
    }
    setSukses(false);
    setResultError(null);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={tutup}
      title={
        processing
          ? "Mengekspor data"
          : sukses
            ? "Ekspor berhasil"
            : "Ekspor gagal"
      }
    >
      <div className="flex flex-col gap-4">
        {processing ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-zinc-700">
              Mengekspor {terambil} dari {totalBaris} baris…
            </p>
            <div className="h-2 w-full bg-zinc-200">
              <div
                className="h-2 bg-primary transition-all"
                style={{
                  width: `${totalBaris > 0 ? Math.round((terambil / totalBaris) * 100) : 0}%`,
                }}
              />
            </div>
          </div>
        ) : resultError ? (
          <div role="alert" className="flex items-start gap-3">
            <FiAlertCircle size={20} className="mt-0.5 shrink-0 text-primary" />
            <p className="text-sm text-zinc-700">{resultError}</p>
          </div>
        ) : sukses ? (
          <div role="status" className="flex items-start gap-3">
            <FiCheckCircle size={20} className="mt-0.5 shrink-0 text-primary" />
            <p className="text-sm text-zinc-700">
              Ekspor berhasil. {totalBaris} baris berhasil diekspor.
            </p>
          </div>
        ) : null}
        {!processing ? (
          <div className="flex justify-end">
            <Button onClick={tutup}>Selesai</Button>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}

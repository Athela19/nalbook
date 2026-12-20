"use client";

import { useEffect, useState, type FormEvent } from "react";
import Form from "@/src/components/ui/Form";
import FormMessage from "@/src/components/ui/FormMessage";
import Button from "@/src/components/ui/Button";
import ActionMenu from "@/src/components/ui/ActionMenu";
import DataGrid, {
  gridCellClass,
  gridRowClass,
} from "@/src/components/ui/DataGrid";
import { SelectDropdown } from "@/src/components/ui/SelectDropdown";
import { TextField } from "@/src/components/ui/TextField";
import { MESSAGES } from "@/src/lib/messages";

interface AkunRow {
  id: string;
  kode: string;
  nama: string;
  tipe: string;
  saldoNormal: string | null;
  indukId: string | null;
  aktif: boolean;
}

interface Draft {
  kode: string;
  nama: string;
  tipe: string;
  saldoNormal: string;
  indukId: string;
  aktif: string;
}

const EMPTY_DRAFT: Draft = {
  kode: "",
  nama: "",
  tipe: "aset",
  saldoNormal: "",
  indukId: "",
  aktif: "aktif",
};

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

export default function AkunSection({ klienId }: { klienId: string }) {
  const [rows, setRows] = useState<AkunRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AkunRow | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      try {
        const response = await fetch(`/api/klien/${klienId}/akun`, {
          signal: controller.signal,
        });
        const data = await response.json().catch(() => null);
        if (!data?.ok) {
          throw new Error("request failed");
        }
        setRows(data.data.rows);
      } catch {
        if (!controller.signal.aborted) {
          setRows([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }
    void load();
    return () => controller.abort();
  }, [klienId, refreshKey]);

  function startEdit(row: AkunRow) {
    setEditingId(row.id);
    setDeleteTarget(null);
    setFormError(null);
    setDraft({
      kode: row.kode,
      nama: row.nama,
      tipe: row.tipe,
      saldoNormal: row.saldoNormal ?? "",
      indukId: row.indukId ?? "",
      aktif: row.aktif ? "aktif" : "nonaktif",
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setFormError(null);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSubmitting(true);
    const payload = {
      kode: draft.kode,
      nama: draft.nama,
      tipe: draft.tipe,
      saldoNormal: draft.saldoNormal || null,
      indukId: draft.indukId || null,
      aktif: draft.aktif === "aktif",
    };
    try {
      const response = await fetch(
        editingId
          ? `/api/klien/${klienId}/akun/${editingId}`
          : `/api/klien/${klienId}/akun`,
        {
          method: editingId ? "PUT" : "POST",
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
      setEditingId(null);
      setDraft(EMPTY_DRAFT);
      setRefreshKey((key) => key + 1);
    } catch {
      setFormError(MESSAGES.COMMON_NETWORK_ERROR);
      setSubmitting(false);
    }
  }

  async function onConfirmDelete() {
    if (!deleteTarget) {
      return;
    }
    setDeleteError(null);
    setDeleting(true);
    try {
      const response = await fetch(
        `/api/klien/${klienId}/akun/${deleteTarget.id}`,
        { method: "DELETE" },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setDeleteError(data?.message ?? MESSAGES.AKUN_NOT_FOUND);
        setDeleting(false);
        return;
      }
      setDeleting(false);
      setDeleteTarget(null);
      if (editingId === deleteTarget.id) {
        cancelEdit();
      }
      setRefreshKey((key) => key + 1);
    } catch {
      setDeleteError(MESSAGES.COMMON_NETWORK_ERROR);
      setDeleting(false);
    }
  }

  function indukLabel(indukId: string | null): string {
    if (!indukId) {
      return "";
    }
    const induk = rows.find((row) => row.id === indukId);
    return induk ? `${induk.kode} — ${induk.nama}` : "";
  }

  return (
    <div className="flex w-full max-w-5xl flex-col gap-4">
      <h4 className="font-semibold text-primary">COA</h4>
      <div className={loading ? "opacity-60" : ""}>
        <DataGrid
          title="Data Akun"
          columns={[
            { label: "Kode" },
            { label: "Nama" },
            { label: "Tipe" },
            { label: "Saldo Normal" },
            { label: "Induk" },
            { label: "Status" },
            { label: "Aksi" },
          ]}
        >
          {rows.map((row) => (
            <tr key={row.id} className={gridRowClass}>
              <td className={`${gridCellClass} font-medium`}>{row.kode}</td>
              <td className={gridCellClass}>{row.nama}</td>
              <td className={gridCellClass}>{tipeLabel(row.tipe)}</td>
              <td className={gridCellClass}>{row.saldoNormal ?? ""}</td>
              <td className={gridCellClass}>{indukLabel(row.indukId)}</td>
              <td className={gridCellClass}>
                {row.aktif ? "Aktif" : "Nonaktif"}
              </td>
              <td className={gridCellClass}>
                <ActionMenu
                  items={[
                    { label: "Edit", onClick: () => startEdit(row) },
                    {
                      label: "Hapus",
                      onClick: () => {
                        setDeleteTarget(row);
                        setDeleteError(null);
                      },
                    },
                  ]}
                />
              </td>
            </tr>
          ))}
        </DataGrid>
      </div>

      {deleteTarget ? (
        <div className="flex flex-col gap-3 border border-zinc-200 p-3">
          <p className="text-sm text-zinc-600">
            Hapus akun{" "}
            <span className="font-medium text-zinc-900">
              {deleteTarget.kode} — {deleteTarget.nama}
            </span>
            ? Akun anak akan kehilangan induknya.
          </p>
          {deleteError ? <FormMessage text={deleteError} /> : null}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setDeleteTarget(null)}
            >
              Batal
            </Button>
            <Button type="button" loading={deleting} onClick={onConfirmDelete}>
              Hapus
            </Button>
          </div>
        </div>
      ) : null}

      <h4 className="font-semibold text-primary">
        {editingId ? "Edit akun" : "Tambah akun"}
      </h4>
      <Form onSubmit={onSubmit} className="flex w-full max-w-xl flex-col gap-4">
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
            setDraft((prev) => ({
              ...prev,
              saldoNormal: event.target.value,
            }))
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
            ...rows
              .filter((row) => row.id !== editingId)
              .map((row) => ({
                value: row.id,
                label: `${row.kode} — ${row.nama}`,
              })),
          ]}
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
        <div className="flex justify-end gap-2">
          {editingId ? (
            <Button type="button" variant="secondary" onClick={cancelEdit}>
              Batal
            </Button>
          ) : null}
          <Button type="submit" loading={submitting}>
            {editingId ? "Simpan" : "Tambah akun"}
          </Button>
        </div>
        {formError ? <FormMessage text={formError} /> : null}
      </Form>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useToast } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { apiCall } from "./api";

export type ClientRecord = {
  id: string;
  client_code: string;
  client_type: string;
  name: string;
  npwp: string | null;
  nik: string | null;
  address: string;
  contact_person: string;
  phone: string;
  email: string;
  status: string;
  assigned_consultant: { id: string; name: string } | null;
};

type ClientFormModalProps = {
  mode: "create" | "edit";
  client?: ClientRecord;
  onClose: () => void;
  onSaved: (message: string) => void;
};

export function ClientFormModal({ mode, client, onClose, onSaved }: ClientFormModalProps) {
  const { showToast } = useToast();
  const [pending, setPending] = useState(false);
  const isEdit = mode === "edit";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const payload = {
      ...(isEdit
        ? {}
        : {
            client_code: String(formData.get("client_code") ?? "").trim(),
            client_type: String(formData.get("client_type") ?? "corporate"),
          }),
      name: String(formData.get("name") ?? "").trim(),
      npwp: String(formData.get("npwp") ?? "").trim(),
      nik: String(formData.get("nik") ?? "").trim(),
      address: String(formData.get("address") ?? "").trim(),
      contact_person: String(formData.get("contact_person") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      email: String(formData.get("email") ?? "").trim(),
    };

    setPending(true);

    const result = await apiCall<ClientRecord>(
      isEdit ? `/api/v1/clients/${client?.id}` : "/api/v1/clients",
      { method: isEdit ? "PATCH" : "POST", body: JSON.stringify(payload) },
    );
    setPending(false);

    if (!result.ok) {
      const messages = [
        ...new Set([result.message, ...Object.values(result.fieldErrors ?? {})].filter(Boolean)),
      ];
      showToast(messages.join(" "), "error");
      return;
    }

    onSaved(isEdit ? "Data klien berhasil diperbarui." : "Klien berhasil dibuat.");
  }

  return (
    <Modal
      title={isEdit ? "Ubah data klien" : "Tambah klien"}
      description={
        isEdit
          ? "Perbarui identitas, alamat, dan kontak klien."
          : "Isi identitas klien. Perusahaan dapat ditambahkan dari detail klien."
      }
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            Batal
          </Button>
          <Button type="submit" form="client-form" disabled={pending}>
            {pending ? "Menyimpan..." : isEdit ? "Simpan perubahan" : "Simpan klien"}
          </Button>
        </>
      }
    >
      <form id="client-form" onSubmit={handleSubmit} noValidate className="space-y-5">
        {isEdit && client ? (
          <div className="grid gap-4 rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-zinc-500">Kode klien</p>
              <p className="font-medium text-zinc-900">{client.client_code}</p>
            </div>
            <div>
              <p className="text-zinc-500">Jenis klien</p>
              <p className="font-medium text-zinc-900">
                {client.client_type === "individual" ? "Individu" : "Badan usaha"}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              id="client_code"
              name="client_code"
              label="Kode klien"
              required
              maxLength={20}
              placeholder="contoh: KLI-001"
            />
            <Select
              id="client_type"
              name="client_type"
              label="Jenis klien"
              defaultValue="corporate"
              options={[
                { value: "corporate", label: "Badan usaha" },
                { value: "individual", label: "Individu" },
              ]}
            />
          </div>
        )}

        <Input
          id="name"
          name="name"
          label="Nama klien"
          required
          maxLength={200}
          defaultValue={client?.name ?? ""}
        />

        <div className="grid gap-5 sm:grid-cols-2">
          <Input
            id="npwp"
            name="npwp"
            label="NPWP"
            defaultValue={client?.npwp ?? ""}
            placeholder="00.000.000.0-000.000"
            hint="15 digit dengan format di atas atau 16 digit. Wajib untuk badan usaha."
          />
          <Input
            id="nik"
            name="nik"
            label="NIK"
            defaultValue={client?.nik ?? ""}
            placeholder="16 digit"
            hint="Wajib untuk individu."
          />
        </div>

        <Input
          id="address"
          name="address"
          label="Alamat"
          required
          defaultValue={client?.address ?? ""}
        />

        <div className="grid gap-5 sm:grid-cols-2">
          <Input
            id="contact_person"
            name="contact_person"
            label="Kontak person"
            required
            defaultValue={client?.contact_person ?? ""}
          />
          <Input
            id="phone"
            name="phone"
            label="Nomor telepon"
            required
            defaultValue={client?.phone ?? ""}
          />
        </div>

        <Input
          id="email"
          name="email"
          label="Email"
          type="email"
          required
          defaultValue={client?.email ?? ""}
        />
      </form>
    </Modal>
  );
}

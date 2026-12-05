"use client";

import { useState } from "react";
import { useToast } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { apiCall } from "./api";
import type { ClientRecord } from "./client-form";
import { SimpleTable } from "@/components/data/simple-table";
import type { SimpleTableColumn } from "@/components/data/simple-table";

export type Company = {
  id: string;
  company_code: string;
  legal_name: string;
  npwp: string;
  pkp_status: string;
  address: string;
  contact_person: string;
  phone: string;
  email: string;
  tax_office: string;
  business_type: string;
  status: string;
};

export type Assignment = {
  id: string;
  user: { id: string; name: string; email: string };
};

export type Consultant = { id: string; name: string; email: string };

type DetailModalProps = {
  client: ClientRecord;
  companies: Company[];
  assignments: Assignment[];
  consultants: Consultant[];
  canWrite: boolean;
  canAssign: boolean;
  onClose: () => void;
  onEdit: (client: ClientRecord) => void;
  onArchive: (client: ClientRecord) => void;
  onChanged: (message: string) => void;
};

const typeLabels: Record<string, string> = {
  individual: "Individu",
  corporate: "Badan usaha",
};

export function ClientDetailModal({
  client,
  companies: initialCompanies,
  assignments: initialAssignments,
  consultants,
  canWrite,
  canAssign,
  onClose,
  onEdit,
  onArchive,
  onChanged,
}: DetailModalProps) {
  const { showToast } = useToast();
  const [companies, setCompanies] = useState(initialCompanies);
  const [assignments, setAssignments] = useState(initialAssignments);
  const [companyForm, setCompanyForm] = useState<
    { mode: "create" } | { mode: "edit"; company: Company } | null
  >(null);

  async function reloadCompanies() {
    const result = await apiCall<Company[]>(
      `/api/v1/clients/${client.id}/companies?page_size=100`,
    );
    if (result.ok) {
      setCompanies(result.data ?? []);
      return;
    }
    showToast(result.message ?? "Daftar perusahaan gagal dimuat.", "error");
  }

  async function reloadAssignments() {
    const result = await apiCall<Assignment[]>(`/api/v1/clients/${client.id}/assignments`);
    if (result.ok) {
      setAssignments(result.data ?? []);
      return;
    }
    showToast(result.message ?? "Daftar penugasan gagal dimuat.", "error");
  }

  async function handleSaveCompany(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload: Record<string, string> = {};

    for (const key of [
      "company_code",
      "legal_name",
      "npwp",
      "pkp_status",
      "address",
      "contact_person",
      "phone",
      "email",
      "tax_office",
      "business_type",
    ]) {
      const value = String(formData.get(key) ?? "").trim();
      if (value) payload[key] = value;
    }

    const editing = companyForm?.mode === "edit" ? companyForm.company : null;

    if (editing) {
      delete payload.company_code;
      delete payload.npwp;
    }

    const result = await apiCall<Company>(
      editing
        ? `/api/v1/companies/${editing.id}`
        : `/api/v1/clients/${client.id}/companies`,
      {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      },
    );

    if (!result.ok) {
      showToast(result.message ?? "Perusahaan gagal disimpan.", "error");
      return;
    }

    form.reset();
    setCompanyForm(null);
    await reloadCompanies();
    onChanged(
      editing
        ? "Perusahaan berhasil diperbarui."
        : "Perusahaan berhasil ditambahkan.",
    );
  }

  async function handleArchiveCompany(company: Company) {
    const reason = window.prompt(`Alasan mengarsipkan ${company.legal_name}:`, "");
    if (!reason || reason.trim().length < 3) return;

    const result = await apiCall(`/api/v1/companies/${company.id}/archive`, {
      method: "POST",
      body: JSON.stringify({ reason: reason.trim() }),
    });

    if (!result.ok) {
      showToast(result.message ?? "Perusahaan gagal diarsipkan.", "error");
      return;
    }

    await reloadCompanies();
    onChanged("Perusahaan berhasil diarsipkan.");
  }

  async function handleAssign(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const userId = String(new FormData(form).get("user_id") ?? "");
    if (!userId) return;

    const result = await apiCall(`/api/v1/clients/${client.id}/assignments`, {
      method: "POST",
      body: JSON.stringify({ user_id: userId }),
    });

    if (!result.ok) {
      showToast(result.message ?? "Konsultan gagal ditugaskan.", "error");
      return;
    }

    form.reset();
    await reloadAssignments();
    onChanged("Konsultan berhasil ditugaskan.");
  }

  async function handleRemoveAssignment(assignment: Assignment) {
    if (!window.confirm(`Cabut penugasan ${assignment.user.name} dari klien ini?`)) return;

    const result = await apiCall(
      `/api/v1/clients/${client.id}/assignments/${assignment.id}`,
      { method: "DELETE" },
    );

    if (!result.ok) {
      showToast(result.message ?? "Penugasan gagal dicabut.", "error");
      return;
    }

    await reloadAssignments();
    onChanged("Penugasan konsultan dicabut.");
  }

  const availableConsultants = consultants.filter(
    (consultant) => !assignments.some((assignment) => assignment.user.id === consultant.id),
  );

  const companyColumns: SimpleTableColumn<Company>[] = [
    {
      key: "company_code",
      header: "Kode",
      render: (company) => (
        <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs text-zinc-600">
          {company.company_code}
        </code>
      ),
    },
    {
      key: "legal_name",
      header: "Nama badan usaha",
      render: (company) => (
        <span className="font-medium text-zinc-900">{company.legal_name}</span>
      ),
    },
    {
      key: "npwp",
      header: "NPWP",
      render: (company) => <span className="text-zinc-600">{company.npwp || "—"}</span>,
    },
    {
      key: "pkp_status",
      header: "PKP",
      render: (company) => (
        <span className="text-zinc-600">
          {company.pkp_status === "pkp" ? "PKP" : "Non PKP"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (company) => (
        <span className="text-zinc-600">
          {company.status === "active" ? "Aktif" : "Diarsipkan"}
        </span>
      ),
    },
    ...(canWrite
      ? [
          {
            key: "actions",
            header: "Aksi",
            align: "right" as const,
            render: (company: Company) =>
              company.status === "active" ? (
                <div className="flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setCompanyForm({ mode: "edit", company })}
                  >
                    Ubah
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleArchiveCompany(company)}
                  >
                    Arsipkan
                  </Button>
                </div>
              ) : (
                <span className="text-xs text-zinc-400">—</span>
              ),
          },
        ]
      : []),
  ];

  return (
    <Modal
      title={client.name}
      description={`Kode klien ${client.client_code}`}
      onClose={onClose}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
          {canWrite && client.status === "active" ? (
            <>
              <Button variant="secondary" onClick={() => onArchive(client)}>
                Arsipkan klien
              </Button>
              <Button onClick={() => onEdit(client)}>Ubah data klien</Button>
            </>
          ) : null}
        </>
      }
    >
      <div className="space-y-6">
        <section>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
            Identitas
          </h3>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-zinc-500">Jenis klien</dt>
              <dd className="font-medium text-zinc-900">
                {typeLabels[client.client_type] ?? client.client_type}
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500">Status</dt>
              <dd className="font-medium text-zinc-900">
                {client.status === "active" ? "Aktif" : "Diarsipkan"}
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500">NPWP</dt>
              <dd className="font-medium text-zinc-900">{client.npwp || "—"}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">NIK</dt>
              <dd className="font-medium text-zinc-900">{client.nik || "—"}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Alamat</dt>
              <dd className="font-medium text-zinc-900">{client.address}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Kontak</dt>
              <dd className="font-medium text-zinc-900">
                {client.contact_person} · {client.phone}
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500">Email</dt>
              <dd className="font-medium text-zinc-900">{client.email}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Konsultan utama</dt>
              <dd className="font-medium text-zinc-900">
                {client.assigned_consultant?.name ?? "Belum ditugaskan"}
              </dd>
            </div>
          </dl>
        </section>

        <section className="border-t border-zinc-200 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
              Perusahaan ({companies.length})
            </h3>
            {canWrite ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  setCompanyForm(
                    companyForm?.mode === "create" ? null : { mode: "create" },
                  )
                }
              >
                {companyForm?.mode === "create" ? "Tutup form" : "Tambah perusahaan"}
              </Button>
            ) : null}
          </div>

          {companies.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-500">Belum ada perusahaan.</p>
          ) : (
            <div className="mt-3">
              <SimpleTable
                rows={companies}
                columns={companyColumns}
                ariaLabel="Perusahaan klien"
                variant="plain"
              />
            </div>
          )}

          {canWrite && companyForm ? (
            <form
              key={
                companyForm.mode === "edit"
                  ? companyForm.company.id
                  : "create-company"
              }
              onSubmit={handleSaveCompany}
              className="mt-4 space-y-4 rounded-lg border border-zinc-200 bg-zinc-50 p-4"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  id="company_code"
                  name="company_code"
                  label="Kode perusahaan"
                  required
                  maxLength={20}
                  readOnly={companyForm.mode === "edit"}
                  defaultValue={
                    companyForm.mode === "edit"
                      ? companyForm.company.company_code
                      : ""
                  }
                  hint={
                    companyForm.mode === "edit"
                      ? "Kode perusahaan tidak dapat diubah."
                      : undefined
                  }
                />
                <Input
                  id="legal_name"
                  name="legal_name"
                  label="Nama badan usaha"
                  required
                  defaultValue={
                    companyForm.mode === "edit"
                      ? companyForm.company.legal_name
                      : ""
                  }
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  id="npwp"
                  name="npwp"
                  label="NPWP perusahaan"
                  required
                  readOnly={companyForm.mode === "edit"}
                  defaultValue={
                    companyForm.mode === "edit" ? companyForm.company.npwp : ""
                  }
                  placeholder="00.000.000.0-000.000"
                  hint={
                    companyForm.mode === "edit"
                      ? "NPWP perusahaan tidak dapat diubah."
                      : "15 digit dengan format di atas atau 16 digit."
                  }
                />
                <Select
                  id="pkp_status"
                  name="pkp_status"
                  label="Status PKP"
                  defaultValue={
                    companyForm.mode === "edit"
                      ? companyForm.company.pkp_status
                      : "non_pkp"
                  }
                  options={[
                    { value: "non_pkp", label: "Non PKP" },
                    { value: "pkp", label: "PKP" },
                  ]}
                />
              </div>
              <Input
                id="address"
                name="address"
                label="Alamat perusahaan"
                required
                defaultValue={
                  companyForm.mode === "edit"
                    ? companyForm.company.address
                    : ""
                }
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  id="contact_person"
                  name="contact_person"
                  label="Kontak person"
                  required
                  defaultValue={
                    companyForm.mode === "edit"
                      ? companyForm.company.contact_person
                      : ""
                  }
                />
                <Input
                  id="phone"
                  name="phone"
                  label="Nomor telepon"
                  required
                  defaultValue={
                    companyForm.mode === "edit" ? companyForm.company.phone : ""
                  }
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  id="email"
                  name="email"
                  label="Email"
                  type="email"
                  required
                  defaultValue={
                    companyForm.mode === "edit" ? companyForm.company.email : ""
                  }
                />
                <Input
                  id="tax_office"
                  name="tax_office"
                  label="Kantor pajak"
                  required
                  defaultValue={
                    companyForm.mode === "edit"
                      ? companyForm.company.tax_office
                      : ""
                  }
                />
              </div>
              <Input
                id="business_type"
                name="business_type"
                label="Jenis usaha"
                required
                defaultValue={
                  companyForm.mode === "edit"
                    ? companyForm.company.business_type
                    : ""
                }
              />
              <div className="flex gap-2">
                <Button type="submit" size="sm">
                  {companyForm.mode === "edit"
                    ? "Simpan perubahan"
                    : "Simpan perusahaan"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setCompanyForm(null)}
                >
                  Batal
                </Button>
              </div>
            </form>
          ) : null}
        </section>

        <section className="border-t border-zinc-200 pt-5">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
            Penugasan konsultan ({assignments.length})
          </h3>

          {assignments.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-500">Belum ada konsultan yang ditugaskan.</p>
          ) : (
            <ul className="mt-3 divide-y divide-zinc-100">
              {assignments.map((assignment) => (
                <li key={assignment.id} className="flex items-center justify-between gap-3 py-2">
                  <div>
                    <p className="text-sm font-medium text-zinc-900">{assignment.user.name}</p>
                    <p className="text-xs text-zinc-500">{assignment.user.email}</p>
                  </div>
                  {canAssign ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleRemoveAssignment(assignment)}
                    >
                      Cabut
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}

          {canAssign ? (
            <form onSubmit={handleAssign} className="mt-4 flex flex-wrap items-end gap-3">
              <div className="min-w-56 flex-1">
                <Select
                  id="user_id"
                  name="user_id"
                  label="Tugaskan konsultan"
                  placeholder="Pilih pengguna"
                  defaultValue=""
                  required
                  options={availableConsultants.map((consultant) => ({
                    value: consultant.id,
                    label: `${consultant.name} — ${consultant.email}`,
                  }))}
                />
              </div>
              <Button type="submit" size="sm" disabled={availableConsultants.length === 0}>
                Tugaskan
              </Button>
            </form>
          ) : null}
        </section>
      </div>
    </Modal>
  );
}

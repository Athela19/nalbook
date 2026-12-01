"use client";

import { useState } from "react";
import { useToast } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { apiCall } from "./api";

export function ArchiveClientModal({
  clientId,
  clientName,
  onClose,
  onArchived,
}: {
  clientId: string;
  clientName: string;
  onClose: () => void;
  onArchived: (message: string) => void;
}) {
  const { showToast } = useToast();
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reason = String(new FormData(event.currentTarget).get("reason") ?? "").trim();
    if (reason.length < 3) {
      showToast("Alasan pengarsipan wajib diisi minimal 3 karakter.", "error");
      return;
    }

    setPending(true);
    const result = await apiCall(`/api/v1/clients/${clientId}/archive`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
    setPending(false);

    if (!result.ok) {
      showToast(result.message ?? "Klien gagal diarsipkan.", "error");
      return;
    }

    onArchived("Klien berhasil diarsipkan.");
  }

  return (
    <Modal
      title="Arsipkan klien"
      description={`Klien ${clientName} tidak akan muncul di daftar aktif, tetapi datanya tetap tersimpan.`}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            Batal
          </Button>
          <Button type="submit" form="archive-client-form" disabled={pending}>
            {pending ? "Mengarsipkan..." : "Arsipkan klien"}
          </Button>
        </>
      }
    >
      <form id="archive-client-form" onSubmit={handleSubmit}>
        <Textarea
          id="reason"
          name="reason"
          label="Alasan pengarsipan"
          rows={3}
          required
          placeholder="Contoh: klien mengakhiri kerja sama per Desember 2026."
        />
      </form>
    </Modal>
  );
}

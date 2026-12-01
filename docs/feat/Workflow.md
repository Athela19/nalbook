# Workflow Persetujuan

Status: draft
Modul PRD: FR-09, FR-12
Terakhir diperbarui: 2026-12-01

## Tujuan

Menyediakan alur kerja draft → review → persetujuan untuk hasil perpajakan dan pelaporan, dengan pemisahan tugas dan riwayat yang dapat diaudit. Fitur ini menjadi kontrol maker-checker sebelum data dikirim atau diarsipkan.

## Ruang lingkup

**Termasuk:**

- Status pekerjaan yang seragam untuk SPT, rekonsiliasi fiskal, dan rekap pajak.
- Pengajuan review oleh penyusun.
- Keputusan reviewer: setujui, minta revisi, atau tolak.
- Persetujuan akhir oleh manager/partner bila kebijakan kantor mensyaratkan.
- Riwayat transisi status beserta aktor, waktu, dan catatan.
- Pemisahan tugas: penyusun tidak dapat menyetujui pekerjaannya sendiri.

**Tidak termasuk:**

- Pengiriman ke DJP (lihat `CoretaxIntegration.md`).
- Perhitungan pajak (lihat `TaxEngine.md`).

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Penyusun (Tax Consultant / Accounting Staff) | Menyusun dan mengajukan review |
| Reviewer | Menyetujui tahap review atau meminta revisi |
| Tax Manager / Director | Persetujuan akhir |
| Auditor | Melihat riwayat tanpa mengubah |

## Alur pengguna

1. Penyusun menyelesaikan draft dan menekan **Ajukan review**.
2. Reviewer memeriksa angka, dokumen pendukung, dan catatan.
3. Reviewer memilih **Setujui** atau **Minta revisi** dengan alasan.
4. Manager/partner memberikan **Persetujuan akhir**.
5. Setelah disetujui, pekerjaan siap dilaporkan atau diarsipkan.

## Aturan bisnis

- Setiap laporan pajak harus melalui validasi dan review (`BR-010`).
- Transisi tidak sah ditolak, misalnya `approved` → `draft` tanpa pembukaan kembali.
- Penyusun dan penyetuju tidak boleh orang yang sama bila kebijakan kantor mensyaratkan.
- Setiap transisi dicatat di audit log (`BR-012`).
- Hasil yang sudah disetujui bersifat immutable; perubahan dilakukan melalui versi baru.

## Data dan relasi

Tabel utama: `tax_returns`, `tax_return_versions`, `audit_logs`.

Kolom status dan jejak approval disimpan pada entitas yang di-workflow-kan; riwayat transisi memakai `audit_logs` dengan `action = "workflow_transition"`.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `status` | text | Status pekerjaan |
| `submitted_by` | uuid | Penyusun |
| `reviewed_by` | uuid | Reviewer |
| `approved_by` | uuid | Penyetuju akhir |
| `note` | text | Catatan revisi/penolakan |

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| POST | `/tax/returns/{id}/submit-review` | Ajukan review |
| POST | `/tax/returns/{id}/approve` | Setujui tahap review |
| POST | `/tax/returns/{id}/approve-final` | Persetujuan akhir |
| POST | `/tax/returns/{id}/request-revision` | Minta revisi |
| POST | `/tax/returns/{id}/reject` | Tolak |
| GET | `/tax/returns/{id}/history` | Riwayat transisi |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Tombol | Ajukan review | Untuk penyusun |
| Tombol | Setujui | Untuk reviewer |
| Tombol | Minta revisi | Wajib catatan |
| Badge | Draf · Menunggu review · Direview · Disetujui · Ditolak | Status pekerjaan |
| Panel | Riwayat persetujuan | Aktor, waktu, catatan |

## Status dan transisi

| Status | Label UI | Transisi berikutnya |
| --- | --- | --- |
| `draft` | Draf | `submitted` |
| `submitted` | Menunggu review | `reviewed`, `revision_required`, `rejected` |
| `reviewed` | Direview | `approved`, `revision_required` |
| `approved` | Disetujui | `submitted_to_djp` |
| `submitted_to_djp` | Dikirim ke DJP | `completed`, `rejected` |
| `completed` | Selesai | — |
| `revision_required` | Perlu revisi | `draft` |
| `rejected` | Ditolak | `draft` |

## Kriteria selesai

- [ ] Status mengikuti tabel transisi dan menolak lompatan tidak sah.
- [ ] Penyusun tidak dapat menyetujui pekerjaannya sendiri.
- [ ] Setiap transisi memiliki aktor dan waktu.
- [ ] Revisi dan penolakan mewajibkan catatan.
- [ ] Riwayat dapat dilihat auditor.

## Catatan teknis

- Simpan transisi dalam satu transaksi bersama perubahan status.
- Gunakan idempotency key pada endpoint transisi agar retry aman.
- Jangan menyimpan status ganda di dua kolom berbeda.

## Referensi

- `docs/PRD.md` — §2.2 Approval workflow, FR-09, BR-010, BR-012
- `docs/ERD.md` — Tax reporting & integration domain
- `docs/API.md` — 7.11 Pelaporan pajak

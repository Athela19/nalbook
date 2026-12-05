# Workflow Review & Approval

Status: draft
Modul PRD: FR-12
Terakhir diperbarui: 2026-12-05

## Tujuan

Mengelola alur persetujuan SPT dengan pemisahan tugas (maker-checker): penyusun tidak boleh menyetujui pekerjaannya sendiri.

## Ruang lingkup

**Termasuk:**
- Transisi status: Draft → Review → Approved → Submitted → Completed.
- Status Rejected dan Revision Required.
- Catatan review dan audit trail.

**Tidak termasuk:**
- Satu user menyusun, menyetujui, dan menandai selesai tanpa kontrol pemisahan tugas.

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Konsultan | Susun SPT |
| Supervisor | Tinjau dan approve/revisi |
| Tax Manager / Partner | Setujui akhir |

## Alur pengguna

1. Konsultan menyusun dan mengirim ke tinjauan.
2. Supervisor memeriksa → approve atau revisi.
3. Jika revisi, kembali ke konsultan.
4. Setelah approved, Manager/Partner setujui akhir.
5. Admin pelaporan kirim ke DJP → simpan BPE → selesai.

## Aturan bisnis

- Setiap laporan melalui validasi dan review (`BR-010`).
- Penyusun tidak boleh menyetujui pekerjaannya sendiri bila kebijakan aktif.
- Transisi status dicatat di audit log.

## Data dan relasi

Tabel: `tax_returns`, `audit_logs`.

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| POST | `/api/v1/tax/returns/{id}/review` | Kirim ke tinjauan |
| POST | `/api/v1/tax/returns/{id}/approve` | Setujui |
| POST | `/api/v1/tax/returns/{id}/reject` | Tolak |
| POST | `/api/v1/tax/returns/{id}/submit` | Kirim ke DJP |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Tombol | Kirim ke tinjauan | Transisi status |
| Tombol | Setujui | Hanya approver |
| Badge | Status SPT | Draf / Ditinjau / Disetujui / Dikirim / Diterima / Ditolak |

## Kriteria selesai

- [ ] Alur review dan approval berjalan dengan pemisahan tugas.
- [ ] Setiap transisi status dicatat di audit log.

## Catatan teknis

- Transisi divalidasi di service layer, bukan UI.
- Sebelum menyimpan keputusan approval, panggil `assertSeparatedApproval(makerId, checkerId)` dari `lib/auth/separation.ts` agar penyusun tidak menyetujui pekerjaannya sendiri.

## Referensi

- `docs/PRD.md` — §2.2 Approval workflow, BR-010

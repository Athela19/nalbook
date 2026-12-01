# Audit Log & Administration

Status: draft
Modul PRD: FR-12
Terakhir diperbarui: 2026-12-01

## Tujuan

Mencatat riwayat aktivitas dan perubahan data penting untuk audit: login history, approval history, document history, perubahan data klien dan SPT.

## Ruang lingkup

**Termasuk:**
- Audit log.
- Login history.
- Approval history.
- User dan role management.
- Backup and recovery.

**Tidak termasuk:**
- Hard delete data transaksi (soft delete saja).

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Admin | Akses audit log dan administrasi |
| Auditor | Baca audit log |

## Alur pengguna

1. Setiap perubahan data penting menulis `audit_logs`.
2. Admin melihat riwayat perubahan via halaman audit.
3. Auditor melihat data baca saja.

## Aturan bisnis

- Setiap perubahan data penting harus tercatat dalam audit log (`BR-012`).
- Transisi status SPT dicatat di audit log.

## Data dan relasi

Tabel: `audit_logs`, `users`, `sessions`.

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/api/v1/audit-logs` | Riwayat audit |
| GET | `/api/v1/users` | Daftar pengguna |
| GET | `/api/v1/roles` | Daftar peran |
| PUT | `/api/v1/settings` | Ubah konfigurasi |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Menu | Audit & Admin | Navigasi utama |
| Tabel | Audit Log | Riwayat perubahan |

## Kriteria selesai

- [ ] Setiap perubahan data penting dicatat di audit log.
- [ ] Login history tersedia.

## Catatan teknis

- Gunakan soft delete (`status='archived'`) untuk klien, perusahaan, dan dokumen.

## Referensi

- `docs/PRD.md` — FR-12, BR-012
- `docs/ERD.md` — audit_logs

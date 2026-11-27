# Audit & Administration

Status: draft
Modul PRD: FR-12
Terakhir diperbarui: 2026-11-27

## Tujuan

Menyediakan riwayat aktivitas, pengelolaan pengguna dan peran, konfigurasi organisasi, serta dukungan pemulihan data.

## Ruang lingkup

**Termasuk:**

- Audit log dan login history.
- Approval history dan document history.
- Manajemen pengguna, role, dan permission.
- Konfigurasi organisasi, perusahaan, dan pajak.
- Backup dan recovery (prosedur operasional).
- Pencabutan sesi dan penonaktifan akun.

**Tidak termasuk:**

- Perhitungan pajak.
- Pengelolaan dokumen (lihat `TaxDocument.md`).

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Super Admin | Semua konfigurasi dan manajemen pengguna |
| Tax Manager | Lihat audit dan atur konfigurasi terbatas |
| Auditor | Lihat audit log |
| Staf | Lihat riwayat aktivitasnya sendiri |

## Alur pengguna

1. Admin membuka **Pengaturan → Pengguna**.
2. Admin membuat pengguna dan memilih role.
3. Admin mengatur permission dan scope klien.
4. Admin dapat menonaktifkan akun atau mencabut sesi.
5. Auditor membuka **Audit log** dan memfilter berdasarkan entitas, user, atau tanggal.

## Aturan bisnis

- Setiap perubahan data penting dicatat di audit log (`BR-012`).
- Audit log tidak dapat diubah atau dihapus oleh pengguna aplikasi.
- Hanya Super Admin yang dapat mengubah role dan permission.
- Role yang masih dipakai tidak dapat dihapus; nonaktifkan saja.
- Akun nonaktif tidak dapat login dan sesinya dicabut.
- Perubahan konfigurasi pajak wajib memiliki alasan dan pelaku.
- Data audit disimpan minimal sesuai kebijakan retensi kantor.
- Backup tidak boleh mengganggu operasional dan harus diuji restore.

## Data dan relasi

Tabel: `audit_logs`, `users`, `roles`, `permissions`, `sessions`.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `action` | text | `create`, `update`, `delete`, `approve`, `login` |
| `entity_type`, `entity_id` | text, uuid | Objek yang berubah |
| `changes` | jsonb | Nilai sebelum dan sesudah |
| `ip` | text | Alamat IP |
| `request_id` | text | Korelasi log |

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET/POST | `/users` | Daftar dan buat pengguna |
| PATCH | `/users/{id}` | Ubah pengguna |
| POST | `/users/{id}/deactivate` | Nonaktifkan |
| GET/POST | `/roles` | Daftar dan buat role |
| PUT | `/roles/{id}/permissions` | Atur permission |
| GET | `/permissions` | Daftar permission |
| GET | `/audit-logs` | Riwayat audit |
| GET/PUT | `/settings` | Konfigurasi organisasi |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Menu | Pengaturan | Navigasi utama |
| Tab | Pengguna · Peran · Audit · Organisasi | Halaman pengaturan |
| Tabel | Riwayat aktivitas | Filter entitas dan tanggal |
| Badge | Aktif / Nonaktif | Status pengguna |
| Dialog | Nonaktifkan pengguna? | Konfirmasi |
| Field | Alasan perubahan | Wajib untuk konfigurasi |

## Kriteria selesai

- [ ] Pengguna dapat dibuat, diubah, dan dinonaktifkan.
- [ ] Role dan permission dapat diatur.
- [ ] Audit log mencatat perubahan penting.
- [ ] Audit log dapat difilter dan tidak dapat diubah.
- [ ] Sesi pengguna dapat dicabut.
- [ ] Konfigurasi organisasi tersimpan dan tercatat.
- [ ] Prosedur backup dan restore terdokumentasi dan diuji.

## Catatan teknis

- Tulis audit log dalam transaksi yang sama dengan perubahan data.
- Jangan menyimpan kata sandi, token, atau data sensitif di `changes`.
- Gunakan `request_id` untuk menghubungkan log aplikasi dan audit.
- Retensi audit log ditentukan kebijakan, bukan dihapus otomatis tanpa persetujuan.

## Referensi

- `docs/PRD.md` — FR-12, BR-012
- `docs/ERD.md` — 3.1 dan 3.7
- `docs/API.md` — 7.14
- `docs/TRD.md` — bagian 11

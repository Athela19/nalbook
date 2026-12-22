# 00 — Roadmap Implementasi

Status: **aktif** · Terakhir diperbarui: 19 Desember 2026
Acuan: `docs/PRD.md` (Rilis bab 16), `docs/TRD.md` bab 12.

Setiap file di bawah adalah rencana satu modul/fase. Konvensi: fitur dikerjakan
sesuai urutan nomor; selesai satu modul = buat catatannya di `docs/feat/` dan
tandai file rencana ini.

| No | Modul | Acuan PRD | Rilis | Status |
| --- | --- | --- | --- | --- |
| 01 | Setup klien, COA, pemetaan & tarif | FR-01…FR-08, FR-AUTH-01…03 | 1 | Sebagian — auth + skema 6 tabel + klien/periode + COA manual + impor COA + saldo awal (FR-06) + pemetaan laporan (FR-04, template 39 baris + dropdown form COA + UI kelola baris laporan di `/baris-laporan`) + tarif (FR-08, CRUD global/per klien di `/tarif`) + edit/hapus periode selesai (`docs/feat/00-auth-login.md`, `docs/feat/01-setup-klien-periode.md`); template garmen (FR-07) belum |
| 02 | Buku kas & bank | FR-10…FR-17, FR-23 | 1 | Belum dibuat |
| 03 | Buku penjualan, pembelian, biaya non-mutasi & subledger | FR-18…FR-22 | 1–2 | Belum dibuat |
| 04 | Neraca lajur & jurnal penyesuaian | FR-30…FR-33, FR-40…FR-43 | 1 | Belum dibuat |
| 05 | Aset tetap & penyusutan | FR-50…FR-53 | 1 | Belum dibuat |
| 06 | Pajak bulanan, PP 55 & equalisasi | FR-60…FR-64 | 1–2 | Belum dibuat |
| 07 | Laporan komersial, fiskal & versi pajak | FR-70…FR-75 | 1–2 | Belum dibuat |
| 08 | SPT Tahunan Orang Pribadi & Badan | FR-80…FR-82 | 3 | Belum dibuat |
| 09 | Penyelesaian layanan: checklist, billing, Coretax/BPE, arsip | FR-83…FR-86 | 3 | Belum dibuat |
| 10 | Tax Planning | FR-87 | 4 | Belum dibuat |
| 11 | Impor & ekspor Excel penuh | FR-94…FR-96 | 1–2 | Sebagian — modal impor shared (chunking flag + rollback) selesai untuk klien & COA (`docs/feat/11-impor-modal-shared.md`); modal ekspor progress chunking dinamis selesai (`docs/feat/11-ekspor-modal-progress.md`); importer per jenis lain & ekspor profil Excel penuh belum |
| 12 | Review: pemeriksaan, temuan, kunci periode, jejak audit | FR-90…FR-93 | 1–2 | Belum dibuat |

## Fondasi sebelum modul 01 (bagian dari modul 01)

- D-1 & D-2 selesai (19 Des 2026): PostgreSQL + Drizzle, auth custom
  cookie+refresh. D-3 (storage) dan D-4 (grid) masih terbuka di TRD bab 11.
- Dependensi fondasi, tabel `users`, Proxy + halaman login, dan struktur
  `src/server/` selesai — lihat `docs/feat/00-auth-login.md`.
- Catat keputusan & dependensi baru di `docs/feat/` saat fondasi selesai.
  (Sisa fondasi modul 01: setup klien/COA di bawah.)

## Kriteria roadmap selesai

Seluruh modul 01–12 berstatus selesai dengan catatan di `docs/feat/`,
golden file LK 2025 lulus (TRD bab 10), dan PRD bab 16 Rilis 1–3 tercapai.

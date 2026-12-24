# 00 — Roadmap Implementasi

Status: **aktif** · Terakhir diperbarui: 22 Desember 2026
Acuan: `docs/PRD.md` bab 16. Isi rencana, urutan, dan kewajiban catatan
`docs/feat/`: `AGENTS.md` ("Konvensi folder & alur fitur") — tidak diulang.

`Rilis` dan `Status` hanya di tabel ini. `Acuan` FR/BR/TRD/ERD hanya di baris
Status tiap rencana.

| No | Modul | Acuan PRD | Rilis | Status |
| --- | --- | --- | --- | --- |
| 01 | Setup klien, COA, pemetaan & tarif | FR-01…FR-08, FR-AUTH-01…03 | 1 | ✅ Selesai 22 Des 2026; periode pindah ke menu `/periode` 24 Des 2026 (`docs/feat/00-auth-login.md`, `docs/feat/01-setup-klien-periode.md`) |
| 02 | Buku kas & bank | FR-10…FR-17, FR-23 | 1 | Belum dibuat |
| 03 | Buku penjualan, pembelian, biaya non-mutasi & subledger | FR-18…FR-22 | 1–2 | Belum dibuat |
| 04 | Neraca lajur & jurnal penyesuaian | FR-30…FR-33, FR-40…FR-43 | 1 | Belum dibuat |
| 05 | Aset tetap & penyusutan | FR-50…FR-53 | 1 | Belum dibuat |
| 06 | Pajak bulanan, PP 55 & equalisasi | FR-60…FR-64 | 1–2 | Belum dibuat |
| 07 | Laporan komersial, fiskal & versi pajak | FR-70…FR-75 | 1–2 | Belum dibuat |
| 08 | SPT Tahunan Orang Pribadi & Badan | FR-80…FR-82 | 3 | Belum dibuat |
| 09 | Penyelesaian layanan: checklist, billing, Coretax/BPE, arsip | FR-83…FR-86 | 3 | Belum dibuat |
| 10 | Tax Planning | FR-87 | 4 | Belum dibuat |
| 11 | Impor & ekspor Excel penuh | FR-94…FR-96 | 1–2 | Sebagian — modal impor shared & modal ekspor progress selesai (`docs/feat/11-impor-modal-shared.md`, `docs/feat/11-ekspor-modal-progress.md`); importer per jenis lain & ekspor profil Excel penuh belum |
| 12 | Review: pemeriksaan, temuan, kunci periode, jejak audit | FR-90…FR-93 | 1–2 | Belum dibuat |

Keputusan terbuka: TRD bab 11 (D-3 storage, D-4 grid, D-5 isi ekspor, D-6 PDF).
Selesai bila semua modul berstatus selesai, golden file lulus (TRD bab 10),
dan PRD bab 16 Rilis 1–3 tercapai.

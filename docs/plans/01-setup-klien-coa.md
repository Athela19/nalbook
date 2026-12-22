# 01 — Setup Klien, COA, Pemetaan & Tarif

Status: **SEBAGIAN** — fondasi auth selesai (`docs/feat/00-auth-login.md`); langkah 1–2 selesai 19 Des 2026 (`docs/feat/01-setup-klien-periode.md`): skema 6 tabel (migration `0001`) + UI klien/periode (buat & tampil); langkah 3 selesai 20 Des 2026: CRUD COA manual di menu COA terpisah (`/coa`, filter klien wajib-pilih); impor COA selesai lewat modal impor modul 11; saldo awal (FR-06) selesai 20 Des 2026; pemetaan laporan (FR-04) selesai 20 Des 2026 (template baris laporan + dropdown di form COA); tarif (FR-08) selesai 22 Des 2026 (CRUD global + per klien di `/tarif`, parameter JSON bebas, overlap ditolak). Template garmen belum dibuat. · Rilis 1 · Acuan: PRD FR-01…FR-08 + FR-AUTH-01…03, BR-12; TRD bab 3–4, 8.1; ERD: `users`, `klien`, `periode_buku` (selesai), `akun`, `baris_laporan`, `tarif_pajak`, `saldo_awal_akun` (tabel ada; saldo awal & pemetaan UI/service selesai, tarif menyusul).

## Tujuan

Fondasi multi-klien: satu klien berkali-kali periode, COA teks dengan pemetaan
laporan dan konfigurasi tarif — menggantikan daftar akun ganda (WS vs NRC) dan
kode angka di file lama.

## Acuan referensi

- `KERTAS KERJA.xlsx` sheet WS (daftar akun ±180 baris, kepala grup 1100/1120/1150/2100/3000, kolom KLASIFIKASI COA) — sumber template COA garmen.
- `LK - FINAL.xlsx` sheet WS yang sama setelah normalisasi, termasuk kasus tabrakan `6200.02` (Gaji) vs `6200.0209999` (Upah) dan kode float `1170.0899…`.

## Cakupan

1. Fondasi TRD bab 3: ~~DB, auth + peran, struktur folder modul, layout ber-login~~ — auth login-only selesai (satu tabel `users`, kolom `role`); peran per klien/organisasi menyusul bersama cakupan 2.
2. CRUD klien (Badan/OP), periode buku, saldo awal per akun (cek D = K). — buat/tampil klien & periode selesai (langkah 1–2, UI sidebar/datagrid/modal); ubah/hapus dan saldo awal belum.
3. COA: kode teks unik per klien, tipe, saldo normal, induk/grup, aktif/nonaktif.
4. Template COA garmen dari WS file; baris laporan NRC/LR/versi pajak; pemetaan akun lewat dropdown (FR-04).
5. `tarif_pajak` bertanggal berlaku per jenis (FR-08), nilai awal dari contoh file sebagai konfigurasi contoh.
6. Impor COA dari sheet WS/LR file lama + laporan normalisasi kode bermasalah (FR-05) — boleh memakai jalur impor modul 11 bila sudah ada, bila belum dibuatkan versi minimalnya di modul ini.

## Kriteria selesai

- Dua klien dengan COA berbeda terisolasi (tes query per `klien_id`).
- Impor COA dari kedua file referensi menghasilkan laporan normalisasi yang
  menampilkan kasus float/tabrakan di atas, bukan error diam-diam.
- Saldo awal tidak seimbang ditolak dengan pesan jelas.
- `docs/feat/01-setup-klien-coa.md` terbit dan modul ini ditandai selesai di roadmap.

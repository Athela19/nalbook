# 01 — Setup Klien, COA, Pemetaan & Tarif

Status: **BELUM DIBUAT** · Rilis 1 · Acuan: PRD FR-01…FR-08, BR-12; TRD bab 3–4; ERD: `klien`, `periode_buku`, `akun`, `baris_laporan`, `tarif_pajak`, `saldo_awal_akun`.

## Tujuan

Fondasi multi-klien: satu klien berkali-kali periode, COA teks dengan pemetaan
laporan dan konfigurasi tarif — menggantikan daftar akun ganda (WS vs NRC) dan
kode angka di file lama.

## Acuan referensi

- `KERTAS KERJA.xlsx` sheet WS (daftar akun ±180 baris, kepala grup 1100/1120/1150/2100/3000, kolom KLASIFIKASI COA) — sumber template COA garmen.
- `LK - FINAL.xlsx` sheet WS yang sama setelah normalisasi, termasuk kasus tabrakan `6200.02` (Gaji) vs `6200.0209999` (Upah) dan kode float `1170.0899…`.

## Cakupan

1. Fondasi TRD bab 3: DB, auth + peran, struktur folder modul, layout ber-login.
2. CRUD klien (Badan/OP), periode buku, saldo awal per akun (cek D = K).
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

# 11 — Impor & Ekspor Excel

Status: **SEBAGIAN** — engine modal impor shared + chunking flag selesai 20 Desember 2026 (`docs/feat/11-impor-modal-shared.md`), aktif untuk klien & COA; modal ekspor progress chunking dinamis (CSV) selesai 20 Desember 2026 (`docs/feat/11-ekspor-modal-progress.md`); importer per jenis lain dan ekspor profil Excel penuh belum · Rilis 1–2 (inti impor menyatu di modul 01–03) · Acuan: PRD FR-94…FR-96, FR-05, FR-15; TRD bab 6–7; ERD: `batch_impor`.

## Tujuan

Satu jalur impor untuk semua format sumber lama dan ekspor hasil dengan susunan
sheet yang sama seperti file referensi — tanpa dependensi file luar/sel tunggal.

## Acuan referensi

- `KERTAS KERJA.xlsx` (profil ekspor 15 sheet) dan `LK - FINAL.xlsx` (profil 25 sheet).
- Format bulanan eksternal yang dirujuk LK: buku penjualan, buku pembelian, WS bulanan internal, mutasi bank, stok opname, Data ORI laporan (daftar lengkap di `docs/refs/README.md`).

## Cakupan

1. Mesin impor umum (TRD bab 6): ~~modal shared, pratinjau, validasi per baris, commit per chunk dengan rollback flag `batch_impor_id`~~ selesai untuk klien & COA; sisa: deteksi jenis file, pemetaan kolom tersimpan per klien, idempotensi hash baris, laporan penolakan yang dapat diunduh.
2. Normalisasi (wajib): kode akun float→teks + deteksi tabrakan, tanggal serial Excel, angka format Indonesia, baris total/selisih dilewati secara eksplisit, nama pihak di-trim/ditandai duplikat.
3. Importer per jenis: kertas kerja lama (buku, ADJ, aset, pajak), mutasi bank (CSV/Excel, FR-15), buku jual/beli bulanan, WS bulanan internal, stok opname, Data ORI.
4. Ekspor dua profil (TRD bab 7): `kertas-kerja` (15 sheet) dan `lk-final` (25 sheet) dengan judul dari klien/periode; nilai wajib, rumus per keputusan D-5. Ekspor CSV per-menu dengan modal progress chunking dinamis sudah selesai (`docs/feat/11-ekspor-modal-progress.md`).
5. Ekspor PDF laporan (FR-96) dari halaman laporan.

## Kriteria selesai

- Kedua file referensi terimpor melalui wizard yang sama; file KK kosong tidak
  crash dan menghasilkan laporan baris dilewati/ditolak yang masuk akal,
  file LK menghasilkan dataset golden file (TRD bab 10).
- Ekspor `lk-final` dari data golden membuka di Excel/LibreOffice dengan
  25 sheet dan angka kunci sama dengan file referensi (±Rp1).
- Impor ulang file yang sama tidak menduplikasi transaksi (hash baris).
- Catatan di `docs/feat/11-impor-ekspor-excel.md`.

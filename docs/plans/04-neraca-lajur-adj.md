# 04 — Neraca Lajur (WS) & Jurnal Penyesuaian (ADJ)

Status: **BELUM DIBUAT** · Rilis 1 · Acuan: PRD FR-30…FR-33, FR-40…FR-43, BR-03, BR-11; TRD bab 5.2; ERD: `jurnal`, `baris_jurnal`, `rekonsiliasi_akun`.

## Tujuan

Inti kertas kerja: WS otomatis dari semua sumber + ADJ bertemplat 1–6 seperti
file, menggantikan SUMIF/VLOOKUP antar-sheet dan rujukan sel tunggal yang rapuh.

## Acuan referensi

- Kedua file sheet WS (COA, Account, Saldo Awal D/K, mutasi per buku D/K, ADJ D/K, total, saldo setelah penyesuaian D/K, Klasifikasi, Rekonsiliasi).
- Kedua file sheet ADJ: kategori 1 Penjualan, 2 Pembelian/Biaya, 3 Persediaan, 4 Reclass, 5 Hutang Pajak Masa Desember, 6 Penyusutan.

## Cakupan

1. WS sebagai agregasi (TRD 5.2): kolom per sumber (kas/bank, penjualan, pembelian, non-mutasi, ADJ), saldo akhir D/K terpisah, subtotal grup akun.
2. Drill-down klik angka → daftar jurnal/transaksi pembentuknya (FR-31); akun kosong/tidak dikenal muncul sebagai peringatan (FR-32 parsial).
3. Kolom rekonsiliasi per akun lawan bukti/subledger (FR-32) dengan selisih.
4. Editor ADJ banyak baris, tolak simpan bila D≠K, nomor otomatis per kategori.
5. Templat ADJ: penjualan (dari buku penjualan/rekap omzet), pembelian/biaya (dari buku pembelian), persediaan awal & akhir (dari `stok_opname` + saldo awal), reclass (piutang direksi↔lain-lain; gaji↔upah↔prive untuk equalisasi modul 06), hutang pajak (dari modul 06), penyusutan (dari modul 05). Nominal templat dari modul sumber, catatan sumber wajib (FR-42).
6. Pivot bulanan per akun gaya BIAYA ORI (FR-33) sebagai query.

## Kriteria selesai

- WS contoh LK 2025: saldo setelah penyesuaian tiap akun sama dengan file
  (±Rp1) termasuk akun ayat silang bersaldo nol.
- Jurnal ADJ contoh (penjualan Rp925.032.184 dari PP 55 pada file, pembelian
  dari Buku Beli, persediaan akhir bahan baku Rp86.780.432) dapat dibuat dari
  templat tanpa mengetik ulang nominal dari file.
- Total ADJ debet = kredit; drill-down menelusur sampai transaksi buku/faktur.
- Catatan di `docs/feat/04-neraca-lajur-adj.md`.

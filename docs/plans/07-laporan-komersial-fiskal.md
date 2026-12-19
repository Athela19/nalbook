# 07 — Laporan Komersial, Fiskal & Versi Pajak

Status: **BELUM DIBUAT** · Rilis 1–2 · Acuan: PRD FR-70…FR-75, BR-04, BR-05, BR-09; TRD bab 5.3; ERD: `akun` (pemetaan), `baris_laporan`, `koreksi_fiskal`, `data_ori_baris`.

## Tujuan

Menerbitkan NRC & LR komersial (manufaktur), kolom fiskal dari koreksi, dan
versi ringkas pajak — menggantikan SUMIF teks klasifikasi dan VLOOKUP file
luar `#REF!` pada file lama.

## Acuan referensi

- `KERTAS KERJA.xlsx` NRC, LR, NRC-PAJAK, LR-PAJAK (struktur & urutan baris).
- `LK - FINAL.xlsx` LR: kolom Komersil/Koreksi/Fiskal + % penjualan, ditambah Data ORI, Selisih, Mapping, Keterangan Selisih; struktur HPP manufaktur (persediaan awal + pembelian + BPTL ± WIP/barang jadi).
- `LK - FINAL.xlsx` NRC dua sisi (Aset | Hutang dan Modal) dengan grup pajak pada kolom G/H untuk NRC-PAJAK.

## Cakupan

1. Perhitungan NRC & LR dari pemetaan akun (FR-70, FR-71); laba periode berjalan otomatis ke modal; ikhtisar 9000 tidak perlu diinput pengguna.
2. Koreksi fiskal per akun (alasan, arah, tetap/temporer) → kolom Fiskal dan dasar versi pajak (FR-72).
3. Versi pajak NRC-PAJAK/LR-PAJAK dari grup pajak akun (FR-74).
4. Komparasi Data ORI klien (FR-73): impor angka laporan internal klien, tampilkan selisih per baris + keterangan (pengganti kolom J/K/M file).
5. Blokir terbit bila pemeriksaan kunci modul 12 gagal atau ada nilai error.

## Kriteria selesai

- Golden file (TRD bab 10): penjualan Rp1.495.119.799,99, HPP Rp1.154.851.769,97,
  laba kotor Rp340.268.030,02, laba setelah PPh 4(2) −Rp22.023.594,26, NRC seimbang.
- Baris kosong template lama (mis. diskon/komisi/retur kain) tampil Rp0, bukan #REF!.
- Perubahan satu koreksi fiskal mengubah hanya kolom Fiskal & versi pajak.
- Catatan di `docs/feat/07-laporan-komersial-fiskal.md`.

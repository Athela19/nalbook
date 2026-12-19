# 10 — Tax Planning

Status: **BELUM DIBUAT** · Rilis 4 · Acuan: PRD FR-87; TRD bab 5.5; ERD: `skenario_tax_planning`, `temuan`, `dokumen_arsip`.

## Tujuan

Mendukung jasa ke-4 `JASA.md` (analisis kondisi, efisiensi, skema, proyeksi,
dampak per transaksi, kepatuhan & risiko, rekomendasi) dari data kertas kerja
yang sudah ada, dan menerbitkan laporan hasilnya.

## Acuan referensi

- `docs/refs/JASA.md` bab 4 (12 sub-layanan Tax Planning).
- Sumber risiko di aplikasi: selisih equalisasi modul 06 dan temuan modul 12.

## Cakupan

1. Skenario/proyeksi (FR-87): asumsi penjualan, biaya, laba per tahun → proyeksi beban pajak memakai kalkulator modul 08 dengan tarif konfigurasi; bandingkan skema (mis. final UMKM vs badan umum bila syarat memenuhi) sebagai skenario terpisah.
2. Analisis dampak per tipe transaksi (beli aset, jual barang, bayar jasa, sewa) sebagai catatan skenario yang menaut ke akun/transaksi terkait.
3. Daftar risiko & kepatuhan otomatis: selisih equalisasi belum terjelaskan, masa pajak terlewat dari modul 09, temuan terbuka modul 12.
4. Laporan Tax Planning terstruktur (kondisi sekarang, potensi efisiensi, proyeksi, risiko, rekomendasi) → ekspor PDF/Excel modul 11.

## Kriteria selesai

- Dua skenario atas data contoh menghasilkan beban pajak berbeda yang dapat
  dijelaskan dari asumsinya, tersimpan dan dapat dicetak ulang.
- Laporan memuat daftar risiko yang sama dengan temuan/equalisasi terbuka saat itu.
- Catatan di `docs/feat/10-tax-planning.md`.

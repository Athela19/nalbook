# 06 — Pajak Bulanan, PP 55 & Equalisasi

Status: **BELUM DIBUAT** · Rilis 1–2 · Acuan: PRD FR-60…FR-64, BR-07, BR-08, BR-11; TRD bab 5.4; ERD: `pajak_bulanan`, `omzet_final`, `bukti_potong`.

## Tujuan

Menggantikan sheet PAJAK (di KK kosong; di LK terisi + bagian EQUALISASI LK)
dan sheet PP 55 dengan perhitungan bertarif konfigurasi dan equalisasi ke LK.

## Cakupan

1. Tabel pajak bulanan per jenis/kategori (21 tetap/tidak tetap/tenaga ahli, 22, 23, 25, 26, 4(2)) — DPP dari input/impor, pajak = DPP × tarif berlaku (FR-60).
2. Omzet final per entitas × masa: omzet buku, omzet terlapor, terutang, status belum terlapor (FR-61).
3. Equalisasi (FR-62): rekap pajak vs mutasi/LK untuk gaji (tetap), upah (tidak tetap), tenaga ahli + beban maklun, dan penjualan vs DPP omzet — tiap selisih wajib berakhir di templat reclass ADJ modul 04 atau temuan modul 12.
4. Jurnal hutang pajak otomatis (FR-63): masa Desember ke hutang PPh 21/23/4(2); PPh 4(2) setahun ke baris beban pajak di LR lewat pemetaan akun.
5. Bukti potong per penerima (FR-64) sebagai dasar DPP dan arsip modul 09.

## Kriteria selesai

- Angka contoh LK 2025 di atas terhitung dari DPP × tarif konfigurasi yang sama.
- Equalisasi gaji/upah/tenaga ahli menampilkan selisih yang sama seperti file
  (termasuk selisih tenaga ahli vs maklun Rp17.579.363) dan seluruhnya berstatus
  terjelaskan oleh jurnal/temuan.
- Hutang pajak Desember sama dengan contoh; tidak ada tarif tertanam di kode.

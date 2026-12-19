# 05 — Aset Tetap & Penyusutan

Status: **BELUM DIBUAT** · Rilis 1 · Acuan: PRD FR-50…FR-53, BR-06; TRD bab 5.1; ERD: `aset_tetap`, `jadwal_penyusutan`.

## Tujuan

Menggantikan sheet PENYUSUTAN (rumus bulan hardcode /12×9 dsb., tanggal kosong
1900) dengan perhitungan dari tanggal perolehan yang benar, komersial & fiskal.

## Acuan referensi

- `KERTAS KERJA.xlsx` & `LK - FINAL.xlsx` sheet PENYUSUTAN (identik):
  harta berwujud (contoh LK: inventaris kantor finger-print Rp1.226.000,
  diperoleh Apr 2025, tarif 25% GL, penyusutan 2025 Rp229.875) dan tidak
  berwujud (merek/merk Rp3.000.000, Nov 2025, amortisasi 2025 Rp125.000),
  rekap per jenis aset, baris pemeriksaan “LK/Selisih” lawan NRC.

## Cakupan

1. Master aset: kelompok, jenis, nama, tanggal, masa manfaat, harga awal & penambahan, metode (garis lurus v1), tarif komersial & fiskal terpisah (FR-50).
2. Hitung pro-rata bulan dari tanggal perolehan sampai akhir periode (FR-51) — fungsi murni teruji unit, termasuk perolehan tengah tahun dan aset lama.
3. Jadwal per periode: tahun berjalan, akumulasi, nilai buku (komersial & fiskal).
4. Rekap per jenis aset + selisih lawan akun akumulasi/beban di WS (FR-52).
5. Jurnal penyusutan & amortisasi otomatis ke kategori ADJ 6 (FR-43), diperbarui bila sumber berubah.

## Kriteria selesai

- Aset contoh LK menghasilkan Rp229.875 (berwujud) dan Rp125.000 (tidak
  berwujud) untuk 2025 dari tanggal perolehan, tanpa angka bulan manual.
- Tanggal kosong ditolak; tidak ada tanggal 1900.
- Saldo akun akumulasi di WS sama dengan jadwal; selisih muncul sebagai pemeriksaan.
- Catatan di `docs/feat/05-aset-tetap-penyusutan.md`.

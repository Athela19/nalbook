# 08 — SPT Tahunan Orang Pribadi & Badan

Status: **BELUM DIBUAT** · Rilis 3 · Acuan: PRD FR-80…FR-82; TRD bab 5.5; ERD: `perhitungan_spt`, `bukti_potong`.

## Tujuan

Menghitung kewajiban tahunan OP dan Badan dari hasil kertas kerja (modul
04–07) dan rekap pajak (modul 06), menghasilkan draft SPT untuk diisikan
operator ke Coretax di luar aplikasi.

## Acuan referensi

- `docs/refs/JASA.md` bab 1 (OP: hitung PPh OP, rekap penghasilan, bukti potong, PTKP/PKP, susun SPT OP, rekonsiliasi) dan bab 2 (Badan: hitung PPh Badan, final UMKM 0,5%, rekonsiliasi fiskal, PKP, kredit pajak 22/23/25, LK fiskal, susun SPT Badan).
- `LK - FINAL.xlsx` LR-PAJAK & PAJAK sebagai sumber laba fiskal dan kredit/pajak masa contoh.

## Cakupan

1. Kalkulator OP (FR-80): rekap penghasilan per sumber, kredit dari bukti potong, PTKP per status, PKP, tarif progresif konfigurasi, kurang/lebih bayar.
2. Kalkulator Badan (FR-81): laba fiskal ± kompensasi kerugian, tarif badan vs skema final UMKM (0,5% dari omzet, syarat dari tarif konfigurasi), kredit PPh 22/23/25, PPh 29 kurang bayar.
3. Hasil tersimpan `perhitungan_spt`; data berubah setelah hitung menandai perlu hitung ulang (TRD 5.5).
4. Draft SPT (FR-82) sebagai ringkasan angka tercetak/ekspor untuk pengisian Coretax — tanpa klaim terhubung ke DJP.

## Kriteria selesai

- Contoh hitung OP (status PTKP, penghasilan campuran, bukti potong) sesuai
  hitung manual yang didokumentasikan di catatan fitur sebagai tabel kasus uji.
- Contoh Badan dari golden file: PKP dari laba fiskal, kredit pajak terpakai,
  status final UMKM ditentukan konfigurasi — bukan hardcode 0,5% di kode.
- Mengubah koreksi fiskal menandai draft Badan “perlu hitung ulang”.
- Catatan di `docs/feat/08-spt-tahunan-op-badan.md`.

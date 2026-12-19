# 02 — Buku Kas & Bank

Status: **BELUM DIBUAT** · Rilis 1 · Acuan: PRD FR-10…FR-17, FR-23, BR-01, BR-02, BR-10; TRD bab 5.1; ERD: `buku_kas_bank`, `transaksi_buku`, `jurnal`/`baris_jurnal`.

## Tujuan

Menggantikan sheet BANK A–D, KAS KECIL, KAS BESAR (dan di LK: 4 rekening BCA,
KAS Tokped, tampungan gabungan) dengan satu tabel transaksi seragam yang
otomatis menjadi jurnal berpasangan.

## Acuan referensi

- `KERTAS KERJA.xlsx` BANK A–D/KAS KECIL/KAS BESAR: kolom Tanggal–Keterangan–COA–Nama Akun–Credit/Debit–Balance; label E/F terbalik di BANK B & KAS KECIL.
- `LK - FINAL.xlsx` sheet per rekening nyata + KAS BESAR (kolom sumber buku & pihak) dan KAS BANK GABUNG ORI/REV (baris gabungan + pivot bulanan per sumber).

## Cakupan

1. Master buku kas/bank/marketplace terhubung ke akun kas/bank.
2. Grid input gaya Excel: tanggal, keterangan, COA lawan (cari kode/nama, keyboard), pihak, uang masuk/keluar; saldo berjalan; tempel banyak baris; salin baris; validasi satu arah (masuk XOR keluar).
3. Jurnal derivasi otomatis per transaksi (TRD 5.1) dengan drill-down dari buku ke jurnal.
4. Ayat silang antar-buku: buat sekali, pasang di dua buku, tandai belum berpasangan (FR-17); akun 1150.xx per pasangan buku mengikuti template COA.
5. Tampilan gabungan semua buku + pivot bulanan per buku (gaya KAS BANK GABUNG) sebagai query, bukan sheet tersimpan.
6. Saran pengodean kata keterangan (FR-16) dan impor mutasi berpemetaan kolom (FR-15) boleh menyusul di modul 11; bila dikerjakan di sini, simpan sebagai bagian modul ini.

## Kriteria selesai

- Mutasi contoh LK 2025 per buku terimpor/terinput dan saldo akhir tiap buku
  cocok dengan saldo di file (toleransi ±Rp1).
- Transaksi tanpa COA dan tanggal di luar periode tertolak/di-flag sebelum ke WS.
- Tidak ada istilah Debit/Kredit terbalik: seluruh buku memakai Masuk/Keluar.
- Catatan di `docs/feat/02-buku-kas-bank.md`.

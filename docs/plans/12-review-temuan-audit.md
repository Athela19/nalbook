# 12 — Review: Pemeriksaan, Temuan, Kunci Periode & Jejak Audit

Status: **BELUM DIBUAT** · Rilis 1–2 · Acuan: PRD FR-90…FR-93, BR-09…BR-11; TRD bab 8; ERD: `temuan`, `jejak_audit`, `periode_buku.status`.

## Tujuan

Menggantikan NOTES dan pemeriksaan baris-bawah di Excel dengan kontrol
otomatis yang berjalan terus-menerus dan gerbang sebelum laporan diterbitkan/dikunci.

## Acuan referensi

- `KERTAS KERJA.xlsx` NOTES (14 kategori kosong) dan `LK - FINAL.xlsx` NOTES terisi (temuan & tindak lanjut per kategori, ringkasan laba versi internal vs susunan ulang).
- Selisih-selisih di LK: WS internal vs susunan ulang, Buku Beli vs WS, DATA ORI vs Komersil, omzet fix vs terlapor, subledger vs akun — semuanya harus berakhir di jurnal/temuan (BR-11).

## Cakupan

1. Mesin pemeriksaan (FR-90): neraca seimbang, jurnal seimbang, ayat silang nol, transaksi tanpa akun, tanggal di luar periode, saldo kas negatif, duplikat mungkin, selisih subledger & rekonsiliasi akun, selisih equalisasi tanpa penjelasan, nilai error. Hasil sebagai daftar per akun/transaksi dengan tautan drill-down modul 04.
2. Pelacak temuan (FR-91): 14 kategori NOTES, temuan, tindak lanjut, status, penanggung jawab, tautan akun/transaksi/jurnal.
3. Kunci periode/engagement (FR-92): setelah terkunci tidak ada tulis kecuali reviewer membuka dengan alasan; ekspor memakai snapshot terkunci.
4. Jejak audit (FR-93): append-only untuk semua perubahan data uang/periode; perubahan nominal menyimpan nilai sebelum/sesudah.
5. Gerbang terbit: modul 07/11 menolak ekspor bila pemeriksaan kritis gagal (D-5/TRD bab 7).

## Kriteria selesai

- Memuat data contoh LK dengan satu selisih dibiarkan: pemeriksaan kritis gagal,
  ekspor tertahan, dan temuan otomatis terbentuk untuk selisih itu.
- Setelah selisih dijelaskan (ADJ/koreksi/temuan selesai), gerbang lulus dan
  periode dapat dikunci; percobaan mengubah transaksi terkunci ditolak dan tercatat.
- Daftar temuan awal sama kategorinya dengan NOTES file, terisi dari kasus LK.
- Catatan di `docs/feat/12-review-temuan-audit.md`.

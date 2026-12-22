# docs/feat/ — Fitur yang Sudah Dibuat

Folder ini berisi catatan **satu file per fitur yang sudah selesai dibuat dan
terverifikasi**, sesuai konvensi di `AGENTS.md`.

## Status saat ini (19 Desember 2026)

- `00-auth-login.md` — **autentikasi login selesai**: cookie access +
  refresh token, satu tabel `users` di PostgreSQL, seed admin, tanpa
  register. Ini fondasi modul 01.
- `01-setup-klien-periode.md` — **langkah 1–2 modul 01 selesai**: enam
  tabel dibuat via migration `0001` (klien, periode_buku, baris_laporan,
  akun, tarif_pajak, saldo_awal_akun) dan halaman klien + periode buku
  dengan sidebar, datagrid titik tiga, dan modal tambah klien.
  Langkah 3 selesai 20 Des 2026: CRUD COA manual di menu COA terpisah (`/coa`).
  Saldo awal (FR-06) selesai 20 Des 2026: editor per periode dengan cek
  total D = K. Pemetaan laporan (FR-04) selesai 20 Des 2026: template baris
  laporan per klien + dropdown pemetaan di form COA. Tarif (FR-08) selesai
  22 Des 2026: CRUD global + per klien di `/tarif`, parameter JSON bebas,
  rentang tumpang tindih ditolak. Template garmen belum dikerjakan.
- `11-impor-modal-shared.md` — **modal impor shared selesai** (20 Des 2026):
  menu Impor & Ekspor sidebar dihapus; `ImportModal` generik (format data + unduh
  template → unggah → preview → chunking dinamis → rollback flag
  `batch_impor_id`) aktif di Klien & COA; tabel `batch_impor` + kolom flag
  (migration `0002`). Importer jenis lain & ekspor profil penuh belum.
- `11-ekspor-modal-progress.md` — **modal ekspor progress selesai**
  (20 Des 2026): klik Export langsung membuka modal berisi header utama +
  progress bar; pengambilan chunking dinamis sama seperti impor (probe total
  → 20/200/2000 per chunk), tanpa retry; CSV kolom tampil terfilter tetap
  dipertahankan. Ekspor profil Excel penuh (kertas-kerja/lk-final) belum.
- Dokumentasi awal: `docs/PRD.md`, `docs/TRD.md`, `docs/ERD.md` (diselaraskan
  dari `KERTAS KERJA.xlsx`, `LK - FINAL.xlsx`, `JASA.md` di `docs/refs/`).
- Modul 02–12 di `docs/plans/` belum dibuat.

## Format catatan fitur

Buat file `docs/feat/<fitur>.md` setiap kali satu rencana di `docs/plans/`
selesai, dengan isi:

```markdown
# <Nama fitur>
Tanggal selesai: YYYY-MM-DD · Rencana: docs/plans/<no>-<slug>.md
## Yang dibuat
## File / komponen yang berubah
## Keputusan teknis
## Cara verifikasi (perintah & hasil)
## Sisa / tindak lanjut
```

Fitur hanya boleh dicatat di sini setelah build/lint/test terkait hijau,
mengikuti kriteria selesai di file rencananya.

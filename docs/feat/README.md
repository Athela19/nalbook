# docs/feat/ — Fitur yang Sudah Dibuat

Folder ini berisi catatan **satu file per fitur yang sudah selesai dibuat dan
terverifikasi**, sesuai konvensi di `AGENTS.md`.

## Status saat ini (19 Desember 2026)

**Belum ada fitur aplikasi yang dibuat.** `app/` masih berupa template bawaan
`create-next-app` (halaman selamat datang Next.js) — itu bukan fitur Pajakin
dan tidak dicatat di sini.

Yang sudah selesai pada tahap ini adalah dokumentasi awal:

- `docs/PRD.md` v0.2 — kebutuhan dari `KERTAS KERJA.xlsx`, `LK - FINAL.xlsx`,
  dan katalog jasa `JASA.md`
- `docs/TRD.md` v0.2 dan `docs/ERD.md` v0.2 — rancangan teknis dan model data
- Struktur `docs/plans/` (rencana fitur, belum dibuat) dan `docs/refs/`
  (referensi read-only)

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

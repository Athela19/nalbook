# 11 — Modal Ekspor Progress (chunking dinamis)

Tanggal selesai: 20 Desember 2026 · Rencana: `docs/plans/11-impor-ekspor-excel.md`

## Yang dibuat

- Komponen shared `ExportModal` (`src/components/ui/ExportModal.tsx`): klik
  **Export** langsung membuka modal berisi hanya header utama (judul status:
  Mengekspor data / Ekspor berhasil / Ekspor gagal) + progress bar, tanpa
  wizard dan tanpa deskripsi singkat.
- Pengambilan data per chunk dinamis mengikuti total data (tier chunk sama dengan impor (docs/feat/11-impor-modal-shared.md)):
  request pertama probe 1 baris untuk membaca `total`, lalu halaman-halaman
  berikutnya diambil sebesar chunk. Progress = baris ter-ACK / total.
- Selesai: file CSV kolom tampil terfilter (perilaku ekspor lama dipertahankan)
  diunduh otomatis dan modal menampilkan alert berhasil; gagal di chunk mana
  pun menghentikan proses (tanpa retry) dengan alert gagal.
- Aktif di **Klien** dan **COA**, menggantikan loop halaman diam-diam
  (`exportCsv`, pageSize 50) di kedua halaman.

## File / komponen yang berubah

- Baru: `src/components/ui/ExportModal.tsx`, `src/lib/ekspor.ts`
  (`ukuranChunkEkspor`, `susunCsv`, `unduhCsv`), `tests/ekspor.test.ts`.
- Ubah: `app/(protected)/klien/KlienList.tsx` + `app/(protected)/coa/CoaList.tsx`
  (tombol Export membuka modal; `ambilHalamanEkspor` per halaman),
  `app/api/klien/route.ts` + `app/api/akun/route.ts` (`pageSize` 1–2000),
  `src/lib/messages.ts` (kunci `EKSPOR_GAGAL`).

## Keputusan teknis

- Tanpa batch/flag DB: ekspor read-only, chunk diambil stateless lewat
  endpoint list yang sudah ada (filter/sort UI diteruskan apa adanya).
- Progress hanya maju setelah chunk ter-ACK server (tier chunk sama dengan impor (docs/feat/11-impor-modal-shared.md));
  kegagalan chunk tidak di-retry otomatis (pengguna klik Export lagi).
- Format tetap CSV kolom tampil seperti perilaku sebelumnya; profil ekspor
  Excel penuh (`kertas-kerja`/`lk-final`) tetap pekerjaan lanjutan modul 11.

## Endpoint

- `GET /api/klien?page=&pageSize=` dan `GET /api/akun?page=&pageSize=` dengan
  pageSize s.d. 2000 untuk chunk ekspor.

## Perubahan database

Tidak ada.

## Cara verifikasi

- `npm run test` — 23 passed (3 baru: tier chunk ekspor + susun CSV).
- `npm run lint` & `npm run build` — hijau.
- Integrasi DB nyata (script tsx sekali jalan, read-only): total klien 14 →
  chunk 20, terambil 14/14; akun pageSize 2000 → 180/180 baris.
- Manual: klik Export di Klien/COA → modal progress → file terunduh.

## Sisa / tindak lanjut

- Profil ekspor Excel penuh modul 11 (`kertas-kerja` 15 sheet / `lk-final`
  25 sheet) dari menu Laporan.
- Uji file multi-chunk tier terbesar end-to-end di UI.
